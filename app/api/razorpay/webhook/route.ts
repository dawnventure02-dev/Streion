import { handleWebhook } from "@/lib/payments";
import { razorpayConfig } from "@/lib/payments/config";

/**
 * Razorpay calls this when a payment is authorised, captured or fails. The signature covers the raw
 * body, so read it as text before parsing. Razorpay sends the same event again until it gets a 2xx.
 */
export async function POST(request: Request) {
  const config = razorpayConfig();
  if (!config) return new Response("Payments are not set up", { status: 503 });
  const body = await request.text();
  const status = await handleWebhook(body, request.headers.get("x-razorpay-signature"), config.webhookSecret);
  return new Response(null, { status });
}
