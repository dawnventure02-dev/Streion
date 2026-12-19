"use client";

import { useActionState } from "react";
import { requestEventReminder, type NotifyState } from "@/app/(site)/actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

/** "Notify me" for one upcoming event. */
export function EventNotifyForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<NotifyState, FormData>(requestEventReminder.bind(null, slug), null);
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <Field
        label="Your email address"
        name="email"
        type="email"
        icon="mail"
        autoComplete="email"
        placeholder="you@example.com"
        required
        aria-invalid={state && !state.ok ? true : undefined}
        aria-describedby="event-notify-message"
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Email me when it opens"}
      </Button>
      <p id="event-notify-message" role="status" className={cn("min-h-5 text-small", state?.ok ? "text-mint-dark" : "text-error-ink")}>
        {state?.message}
      </p>
    </form>
  );
}
