// @vitest-environment node
import { describe, expect, test } from "vitest";
import { readPaymentEvent, signWebhook, webhookIsGenuine } from "./webhook";

const body = JSON.stringify({
  event: "payment.captured",
  payload: { payment: { entity: { id: "pay_1", order_id: "order_1", amount: 59900, currency: "INR", method: "upi", email: "a@example.com", contact: "+919876543210", vpa: "a@upi" } } },
});

describe("razorpay webhooks", () => {
  test("only a body signed with our secret is genuine", () => {
    const signature = signWebhook(body, "secret");
    expect(webhookIsGenuine(body, signature, "secret")).toBe(true);
    expect(webhookIsGenuine(body.replace("59900", "100"), signature, "secret")).toBe(false);
    expect(webhookIsGenuine(body, signature, "other")).toBe(false);
    expect(webhookIsGenuine(body, null, "secret")).toBe(false);
    expect(webhookIsGenuine(body, "short", "secret")).toBe(false);
  });
  test("keeps no contact details", () => {
    const event = readPaymentEvent(body);
    expect(event).toMatchObject({ kind: "captured", razorpayOrderId: "order_1", razorpayPaymentId: "pay_1", amountPaise: 59900 });
    expect(JSON.stringify(event)).not.toMatch(/example\.com|98765|a@upi/);
  });
  test("ignores other events, other currencies and broken bodies", () => {
    expect(readPaymentEvent(body.replace("payment.captured", "refund.created"))).toBeNull();
    expect(readPaymentEvent(body.replace("INR", "USD"))).toBeNull();
    expect(readPaymentEvent("nope")).toBeNull();
  });
});
