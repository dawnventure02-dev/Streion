/** Checking and reading Razorpay webhooks. Pure: the route handler and the local test page share it. */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentEvent } from "@/lib/orders/orders";

export function signWebhook(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function webhookIsGenuine(body: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signWebhook(body, secret));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** The events we act on; anything else is null. Keeps the method, drops the payer's email, phone and UPI id. */
export function readPaymentEvent(body: string): PaymentEvent | null {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return null;
  }
  const { event, payload } = (data ?? {}) as { event?: string; payload?: { payment?: { entity?: Record<string, unknown> } } };
  const kind = { "payment.authorized": "authorized", "payment.captured": "captured", "payment.failed": "failed" }[event ?? ""] as PaymentEvent["kind"] | undefined;
  const p = payload?.payment?.entity;
  if (!kind || !p || typeof p.id !== "string" || typeof p.order_id !== "string" || typeof p.amount !== "number" || p.currency !== "INR") return null;
  return {
    kind,
    razorpayOrderId: p.order_id,
    razorpayPaymentId: p.id,
    amountPaise: p.amount,
    details: { event, method: p.method ?? null, error: p.error_code ?? null },
  };
}
