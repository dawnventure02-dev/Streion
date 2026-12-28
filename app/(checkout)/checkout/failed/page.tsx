import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { RetryPayment } from "@/components/checkout/OrderResult";
import { ownOrderFromQuery } from "@/lib/own-order";

export const metadata: Metadata = { title: "Payment not completed", robots: { index: false } };

export default function FailedPage({ searchParams }: PageProps<"/checkout/failed">) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <Failed searchParams={searchParams} />
    </Suspense>
  );
}

async function Failed({ searchParams }: Pick<PageProps<"/checkout/failed">, "searchParams">) {
  const { order, event, registration, items } = await ownOrderFromQuery(searchParams, "/checkout/failed");
  if (order.status === "paid") redirect(`/checkout/success?order=${order.id}`);
  const what = event ? `${event.title}, ${registration?.distanceKm} km` : items[0]?.name;
  return (
    <Notice icon="refund" tone="bad" title="Your payment didn’t go through" actions={<RetryPayment orderId={order.id} />}>
      <p>We haven’t received a payment for {what}, so you’re not registered yet. Your details are saved.</p>
      <p>If money left your account, your bank returns it automatically, usually within 5 to 7 working days.</p>
    </Notice>
  );
}
