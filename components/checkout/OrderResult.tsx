"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { retryPayment, type CheckoutState } from "@/app/(checkout)/actions";
import { Button } from "@/components/ui/Button";
import { RazorpayWindow } from "./RazorpayWindow";

/** While the webhook is on its way: check again every 3 seconds, for up to 2 minutes. */
export function WaitForPayment() {
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const waiting = checks < 40;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      router.refresh();
      setChecks((n) => n + 1);
    }, 3_000);
    return () => clearTimeout(timer);
  }, [checks, waiting, router]);
  return (
    <p role="status">
      {waiting ? "This usually takes a few seconds. You can also close this page: we’ll email you." : "This is taking longer than usual. We’ll email you as soon as it’s confirmed. Please don’t pay again."}
    </p>
  );
}

export function RetryPayment({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState<CheckoutState>(retryPayment.bind(null, orderId), null);
  return (
    <form action={action} className="flex flex-col items-center gap-3">
      <Button type="submit" disabled={pending || Boolean(state?.payment)}>
        Try the payment again
      </Button>
      {state?.payment ? <RazorpayWindow payment={state.payment} /> : null}
      {state?.error ? <p role="alert" className="text-small text-error-ink">{state.error}</p> : null}
    </form>
  );
}
