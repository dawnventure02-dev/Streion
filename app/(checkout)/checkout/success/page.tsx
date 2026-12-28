import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { WaitForPayment } from "@/components/checkout/OrderResult";
import { Button } from "@/components/ui/Button";
import { formatDateRange, formatDay } from "@/lib/format";
import { ownOrderFromQuery } from "@/lib/own-order";
import { PASSES, type PassKind } from "@/lib/passes";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <Result searchParams={searchParams} />
    </Suspense>
  );
}

/** Says "confirmed" only when the webhook has said so. Until then, it waits. */
async function Result({ searchParams }: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const { order, registration, event, pass } = await ownOrderFromQuery(searchParams, "/checkout/success");
  if (order.status !== "paid") {
    return (
      <Notice icon="clock" title="Confirming your payment">
        <WaitForPayment />
      </Notice>
    );
  }
  if (event && registration?.status === "pending_payment") {
    return (
      <Notice icon="help" title="Your payment arrived, but we need to check something" actions={<Button href="/contact">Contact us</Button>}>
        <p>Your registration didn’t complete on its own. Our team can see this and will sort it out. Please don’t pay again.</p>
      </Notice>
    );
  }
  if (event && registration?.proofDeadline) {
    return (
      <Notice
        icon="check"
        tone="good"
        title="You’re in!"
        actions={
          <>
            <Button href="/dashboard">Open my dashboard</Button>
            <Button href="/dashboard/postcards" variant="outline">
              Read the postcards
            </Button>
          </>
        }
      >
        <p>
          <strong className="text-ink">{event.title}</strong>, {registration.distanceKm} km. Your bib number is <strong className="text-ink">{registration.bibNumber}</strong>.
        </p>
        <ol className="mx-auto mt-3 flex max-w-[440px] list-decimal flex-col gap-2 pl-5 text-left">
          <li>Read your postcards about the places on your route.</li>
          <li>Run any day, {formatDateRange(event.runWindowStart, event.runWindowEnd)}.</li>
          <li>Send your proof by {formatDay(registration.proofDeadline)}, 11:59 pm IST.</li>
        </ol>
        <p className="text-[14px]">We’ve emailed you a copy.</p>
      </Notice>
    );
  }
  return (
    <Notice icon="check" tone="good" title={pass ? "Your pass is ready" : "Thank you"} actions={<Button href={pass ? "/events" : "/dashboard/shipments"}>{pass ? "See the season" : "Track my board"}</Button>}>
      {pass ? (
        <p>
          {PASSES[pass.kind as PassKind].name} number {pass.number}. Register for each run as it opens, and your pass covers the entry.
        </p>
      ) : (
        <p>We’ll email you when your board ships.</p>
      )}
    </Notice>
  );
}
