import { authMode } from "@/lib/auth/config";

/**
 * How checkout takes money.
 * - razorpay: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are set (test or live keys).
 * - local: development without Supabase. A test page sends the same signed webhook Razorpay would.
 * - off: a real database but no Razorpay keys. Checkout says payments aren't open yet, and nobody can
 *   register for free by accident.
 */
export type PaymentMode = "razorpay" | "local" | "off";

export function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return keyId && keySecret && webhookSecret ? { keyId, keySecret, webhookSecret } : null;
}

export function paymentMode(): PaymentMode {
  if (razorpayConfig()) return "razorpay";
  return authMode() === "local" ? "local" : "off";
}
