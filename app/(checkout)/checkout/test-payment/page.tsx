import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { simulatePayment } from "@/app/(checkout)/actions";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { Button } from "@/components/ui/Button";
import { formatRupees } from "@/lib/format";
import { ownOrderFromQuery } from "@/lib/own-order";
import { paymentMode } from "@/lib/payments/config";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

/** Local development only: stands in for Razorpay's window. With Razorpay or Supabase set up it doesn't exist. */
export default function TestPaymentPage({ searchParams }: PageProps<"/checkout/test-payment">) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <TestPayment searchParams={searchParams} />
    </Suspense>
  );
}

async function TestPayment({ searchParams }: Pick<PageProps<"/checkout/test-payment">, "searchParams">) {
  await connection();
  if (paymentMode() !== "local") notFound();
  const { order } = await ownOrderFromQuery(searchParams, "/checkout/test-payment");
  return (
    <Notice
      icon="card"
      title="Test payment"
      actions={
        <>
          <form action={simulatePayment.bind(null, order.id, "captured")}>
            <Button type="submit">Payment succeeds</Button>
          </form>
          <form action={simulatePayment.bind(null, order.id, "failed")}>
            <Button type="submit" variant="outline">
              Payment fails
            </Button>
          </form>
        </>
      }
    >
      <p>No real money. This stands in for Razorpay while you work locally: {formatRupees(order.totalPaise)}.</p>
    </Notice>
  );
}
