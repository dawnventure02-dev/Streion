"use client";

import { useActionState, type ReactNode } from "react";
import { sendContact, sendTeamEnquiry, type EnquiryState } from "@/app/(site)/enquiry-actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { TextArea } from "@/components/ui/TextArea";
import { Turnstile } from "./Turnstile";

type Action = (prev: EnquiryState, fd: FormData) => Promise<EnquiryState>;

function EnquiryForm({ action, submit, children }: { action: Action; submit: string; children: (v: Record<string, string>, e: Record<string, string | undefined>) => ReactNode }) {
  const [state, run, pending] = useActionState<EnquiryState, FormData>(action, null);
  if (state?.ok) {
    return (
      <div role="status" className="flex items-center gap-4 rounded-card bg-mint p-6 font-semibold">
        <Icon name="check" />
        {state.message}
      </div>
    );
  }
  return (
    <form action={run} noValidate className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 md:p-8">
      {children(state?.values ?? {}, state?.errors ?? {})}
      <Turnstile answer={state} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sending…" : submit}
      </Button>
      {state?.message ? (
        <p role="alert" className="text-small text-error-ink">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function ContactForm() {
  return (
    <EnquiryForm action={sendContact} submit="Send message">
      {(v, e) => (
        <>
          <Field label="Your name" name="name" autoComplete="name" defaultValue={v.name} error={e.name} />
          <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} error={e.email} />
          <TextArea label="Message" name="message" rows={6} maxLength={3000} defaultValue={v.message} error={e.message} hint="Asking about a registration? Include your bib number." />
        </>
      )}
    </EnquiryForm>
  );
}

export function TeamForm() {
  return (
    <EnquiryForm action={sendTeamEnquiry} submit="Send enquiry">
      {(v, e) => (
        <>
          <Field label="Company, school or club" name="organisation" autoComplete="organization" defaultValue={v.organisation} error={e.organisation} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your name" name="name" autoComplete="name" defaultValue={v.name} error={e.name} />
            <Field label="How many people?" name="groupSize" inputMode="numeric" defaultValue={v.groupSize} error={e.groupSize} />
            <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} error={e.email} />
            <Field label="Mobile number (optional)" name="phone" type="tel" autoComplete="tel-national" defaultValue={v.phone} error={e.phone} />
          </div>
          <TextArea label="Anything else? (optional)" name="message" maxLength={3000} defaultValue={v.message} error={e.message} />
        </>
      )}
    </EnquiryForm>
  );
}
