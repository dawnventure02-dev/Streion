"use client";

import { useActionState } from "react";
import { requestNewRegionEmail, type NotifyState } from "@/app/(site)/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/** "Be first when a new region opens" (design 01): one email field and one button. */
export function NotifyBand() {
  const [state, action, pending] = useActionState<NotifyState, FormData>(requestNewRegionEmail, null);
  return (
    <section
      aria-labelledby="notify-title"
      className="relative overflow-hidden rounded-panel bg-[#D7EAFB] px-6 py-10 md:px-12 md:py-12"
    >
      <div aria-hidden className="absolute -top-24 -right-16 size-[300px] rounded-full bg-peach/45" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="notify-title" className="font-heading text-[30px] leading-9 tracking-[-0.6px]">
            Be first when a new region opens
          </h2>
          <p className="mt-2 text-ink-2">One email when each new region opens. No spam.</p>
        </div>
        <form action={action} className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto" noValidate>
          <label htmlFor="notify-email" className="sr-only">
            Your email address
          </label>
          <div className="flex h-14 flex-1 items-center gap-2.5 rounded-full border-[1.2px] border-line bg-white px-5 focus-within:border-link lg:w-[320px]">
            <Icon name="mail" size={20} strokeWidth={1.8} className="text-ink-3" />
            <input
              id="notify-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="Your email address"
              aria-describedby="notify-message"
              aria-invalid={state && !state.ok ? true : undefined}
              className="h-full w-full bg-transparent text-[16px] placeholder:text-ink-3 focus:outline-none"
            />
          </div>
          <Button type="submit" size="lg" disabled={pending} className="sm:w-auto">
            {pending ? "Saving…" : "Notify me"}
          </Button>
        </form>
      </div>
      <p id="notify-message" role="status" className={cn("relative mt-3 min-h-5 text-small lg:text-right", state?.ok ? "text-mint-dark" : "text-error-ink")}>
        {state?.message}
      </p>
    </section>
  );
}
