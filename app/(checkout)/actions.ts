"use server";

import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { parseCheckout, parseChoice, type FieldErrors } from "@/lib/checkout-rules";
import { eventStatus } from "@/lib/event-status";
import { CheckoutError, createBoardOrder, createPassOrder, createRunOrder, loadCheckoutEvent, loadOrder, type NewOrder } from "@/lib/orders/orders";
import { passBySlug } from "@/lib/passes";
import { describeOrder, handleWebhook, localWebhookSecret, razorpayOrderFor, sendOrderConfirmation } from "@/lib/payments";
import { paymentMode, razorpayConfig } from "@/lib/payments/config";
import { signWebhook } from "@/lib/payments/webhook";
import { TOO_MANY, tooMany } from "@/lib/guard";

/** What the browser needs to open Razorpay's window. */
export type PaymentStart = {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  orderId: string;
  description: string;
  prefill: { name: string; email: string };
};
export type CheckoutState = { error?: string; fieldErrors?: FieldErrors; values?: Record<string, string>; payment?: PaymentStart } | null;

/** What is being bought. Sent by the browser, so every part is checked again here. */
export type CheckoutTarget = { kind: "run"; slug: string; choice: Record<string, string> } | { kind: "pass"; pass: string } | { kind: "board" };

const UUID = /^[0-9a-f-]{36}$/i;

export async function placeOrder(target: CheckoutTarget, _prev: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const user = await requireUser("/events");
  const get = (name: string) => String(fd.get(name) ?? "");
  const values = Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]);
  const fail = (error: string): CheckoutState => ({ error, values });
  if (paymentMode() === "off") return fail("Payments aren’t open yet. Please come back soon.");
  if (await tooMany("checkout", user.id)) return fail(TOO_MANY);

  const db = await getDb();
  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id));
  const event = target.kind === "run" ? await loadCheckoutEvent(db, String(target.slug)) : null;
  const choice = target.kind === "run" && event ? parseChoice((n) => String(target.choice?.[n] ?? ""), { ...event.event, hasTshirt: Boolean(event.tshirt) }) : null;
  if (target.kind === "run" && !choice) return fail("Something is missing from your choices. Go back to the event page and choose again.");

  const parsed = parseCheckout(get, { tshirt: choice?.tshirt ?? false, bib: target.kind === "run", adult: !profile?.adultConfirmedAt });
  if (!parsed.ok) return { fieldErrors: parsed.errors, values, error: "Check the highlighted fields." };

  let order: NewOrder;
  const now = new Date();
  try {
    if (target.kind === "run") {
      order = await createRunOrder(db, { userId: user.id, slug: String(target.slug), choice: choice!, details: parsed.value, now });
    } else if (target.kind === "pass") {
      const kind = passBySlug(String(target.pass));
      if (!kind) return fail("We couldn’t find this pass.");
      order = await createPassOrder(db, { userId: user.id, kind, address: parsed.value.address, now });
    } else {
      order = await createBoardOrder(db, { userId: user.id, address: parsed.value.address });
    }
  } catch (e) {
    if (e instanceof CheckoutError) return fail(e.message);
    throw e;
  }

  await db
    .update(schema.profiles)
    .set({ fullName: parsed.value.address.recipientName, bibName: parsed.value.bibName || profile?.bibName, adultConfirmedAt: profile?.adultConfirmedAt ?? now })
    .where(eq(schema.profiles.userId, user.id));
  // Google accounts have no number yet. If it is on another account, keep it on the address only.
  if (!profile?.phone) {
    await db
      .update(schema.profiles)
      .set({ phone: parsed.value.address.phone })
      .where(and(eq(schema.profiles.userId, user.id), isNull(schema.profiles.phone)))
      .catch(() => undefined);
  }

  if (order.totalPaise === 0) {
    await sendOrderConfirmation(order.orderId);
    redirect(`/checkout/success?order=${order.orderId}`);
  }
  return startPayment(order.orderId, user);
}

/** "Try again" on the failed page: pays the same order, so nobody ends up registered twice. */
export async function retryPayment(orderId: string, _prev: CheckoutState): Promise<CheckoutState> {
  void _prev;
  const user = await requireUser();
  if (paymentMode() === "off") return { error: "Payments aren’t open right now. Please come back soon." };
  return startPayment(String(orderId), user);
}

async function startPayment(orderId: string, user: CurrentUser): Promise<CheckoutState> {
  const db = await getDb();
  const found = UUID.test(orderId) ? await loadOrder(db, orderId) : null;
  if (!found || found.order.userId !== user.id) return { error: "We couldn’t find this order." };
  if (found.order.status === "paid") redirect(`/checkout/success?order=${orderId}`);
  if (found.event && eventStatus(found.event) !== "open") return { error: "Registrations for this run have closed since you started." };
  let razorpayOrderId: string;
  try {
    razorpayOrderId = await razorpayOrderFor(found.order);
  } catch {
    return { error: "We couldn’t reach the payment service. Nothing was charged. Please try again in a minute." };
  }
  const config = razorpayConfig();
  if (!config) redirect(`/checkout/test-payment?order=${orderId}`);
  return {
    payment: {
      keyId: config.keyId,
      razorpayOrderId,
      amountPaise: found.order.totalPaise,
      orderId,
      description: describeOrder(found),
      prefill: { name: user.fullName, email: user.email },
    },
  };
}

/** Local mode only: pretend to be Razorpay, through the same signed webhook the real one uses. */
export async function simulatePayment(orderId: string, outcome: "captured" | "failed") {
  if (paymentMode() !== "local") throw new Error("Test payments are off");
  const user = await requireUser();
  const found = UUID.test(String(orderId)) ? await loadOrder(await getDb(), orderId) : null;
  if (!found || found.order.userId !== user.id) redirect("/dashboard");
  const captured = outcome === "captured";
  const body = JSON.stringify({
    event: captured ? "payment.captured" : "payment.failed",
    payload: { payment: { entity: { id: `pay_local_${crypto.randomUUID()}`, order_id: found.order.razorpayOrderId, amount: found.order.totalPaise, currency: "INR", method: "test" } } },
  });
  await handleWebhook(body, signWebhook(body, localWebhookSecret), localWebhookSecret);
  redirect(`/checkout/${captured ? "success" : "failed"}?order=${orderId}`);
}
