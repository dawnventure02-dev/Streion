"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { PaymentStart } from "@/app/(checkout)/actions";

type Razorpay = new (options: Record<string, unknown>) => { open: () => void };
const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

function loadScript(): Promise<Razorpay> {
  const ready = () => (window as unknown as { Razorpay?: Razorpay }).Razorpay;
  return new Promise((resolve, reject) => {
    const loaded = ready();
    if (loaded) return resolve(loaded);
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => (ready() ? resolve(ready()!) : reject(new Error("Razorpay did not load")));
    script.onerror = () => reject(new Error("Razorpay did not load"));
    document.body.append(script);
  });
}

/**
 * Opens Razorpay's own window, where the runner picks UPI, card or net banking. Whatever it reports,
 * only the signed webhook confirms a registration: this just moves the runner to the right page.
 */
export function RazorpayWindow({ payment }: { payment: PaymentStart }) {
  const router = useRouter();
  useEffect(() => {
    let stale = false;
    const failed = () => router.push(`/checkout/failed?order=${payment.orderId}`);
    loadScript()
      .then((Checkout) => {
        if (stale) return;
        new Checkout({
          key: payment.keyId,
          order_id: payment.razorpayOrderId,
          amount: payment.amountPaise,
          currency: "INR",
          name: "Streion",
          description: payment.description,
          prefill: payment.prefill,
          theme: { color: "#13203B" },
          handler: () => router.push(`/checkout/success?order=${payment.orderId}`),
          modal: { ondismiss: failed },
        }).open();
      })
      .catch(failed);
    return () => {
      stale = true;
    };
  }, [payment, router]);
  return <p role="status" className="text-small text-ink-2">Opening the payment window…</p>;
}
