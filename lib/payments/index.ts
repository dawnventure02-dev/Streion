import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { authUsers } from "drizzle-orm/supabase";
import { siteOrigin } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { applyPaymentEvent, loadOrder, type LoadedOrder, type PaymentOutcome } from "@/lib/orders/orders";
import type { PassKind } from "@/lib/passes";
import { razorpayConfig } from "./config";
import { readPaymentEvent, webhookIsGenuine } from "./webhook";

/** Signs the local test page's webhooks. Random per process, so nothing outside can forge one. */
export const localWebhookSecret = ((globalThis as unknown as { streionWebhookSecret?: string }).streionWebhookSecret ??= randomBytes(24).toString("hex"));

/** Make sure Razorpay has an order for this amount and return its id. Retries reuse the same one. */
export async function razorpayOrderFor(order: LoadedOrder["order"]): Promise<string> {
  if (order.razorpayOrderId) return order.razorpayOrderId;
  const config = razorpayConfig();
  let id = `local_${order.id}`;
  if (config) {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: order.totalPaise, currency: "INR", receipt: order.id }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Razorpay refused to create an order (status ${response.status})`);
    id = ((await response.json()) as { id: string }).id;
  }
  const db = await getDb();
  await db.update(schema.orders).set({ razorpayOrderId: id }).where(eq(schema.orders.id, order.id));
  return id;
}

/** Everything the webhook route does. Returns the HTTP status to answer with. */
export async function handleWebhook(body: string, signature: string | null, secret: string): Promise<number> {
  if (!webhookIsGenuine(body, signature, secret)) return 400;
  const event = readPaymentEvent(body);
  if (!event) return 200; // genuine, but nothing we act on
  const outcome = await applyPaymentEvent(await getDb(), event, new Date());
  if (outcome.result === "unknown_order") console.error("[streion] Razorpay webhook for an order we don't have");
  await announce(outcome);
  return 200;
}

async function announce(outcome: PaymentOutcome) {
  if (outcome.result === "settled") await sendOrderConfirmation(outcome.orderId);
  if (outcome.result === "failed") {
    const found = await orderWithEmail(outcome.orderId);
    if (found) await sendEmail(found.email, messages.paymentFailed(await siteOrigin(), describeOrder(found.order), outcome.orderId));
  }
}

async function orderWithEmail(orderId: string) {
  const db = await getDb();
  const order = await loadOrder(db, orderId);
  if (!order?.order.userId) return null;
  const [user] = await db.select({ email: authUsers.email }).from(authUsers).where(eq(authUsers.id, order.order.userId));
  return user?.email ? { order, email: user.email } : null;
}

export function describeOrder(o: LoadedOrder): string {
  return o.event ? `${o.event.title}, ${o.registration?.distanceKm} km` : (o.items[0]?.name ?? "your order");
}

/** "You're in", with the bib, dates and receipt number. Also used when a pass covers the whole order. */
export async function sendOrderConfirmation(orderId: string) {
  const found = await orderWithEmail(orderId);
  if (!found) return;
  const { order: o, email } = found;
  const origin = await siteOrigin();
  const invoice = o.invoice?.invoiceNumber ?? null;
  if (o.event && o.registration?.proofDeadline) {
    const db = await getDb();
    const [postcard] = await db.select({ id: schema.postcards.id }).from(schema.postcards).where(eq(schema.postcards.eventId, o.event.id)).limit(1);
    await sendEmail(email, messages.registrationConfirmed(origin, { ...o.event, distanceKm: o.registration.distanceKm, proofDeadline: o.registration.proofDeadline, bibNumber: o.registration.bibNumber }, invoice, Boolean(postcard)));
  } else if (o.pass) {
    await sendEmail(email, messages.passConfirmed(origin, o.pass.kind as PassKind, o.pass.number, invoice));
  } else if (o.items[0]?.kind === "board") {
    await sendEmail(email, messages.boardConfirmed(origin, invoice));
  }
}
