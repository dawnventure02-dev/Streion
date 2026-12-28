"use client";

import { useActionState } from "react";
import { deleteAccount, saveAddress, saveDetails, type SaveState } from "@/app/(dashboard)/actions";
import { AddressFields } from "@/components/checkout/AddressFields";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

type Values = Record<string, string>;

function Result({ state }: { state: SaveState }) {
  return (
    <p role="status" className={`min-h-5 text-small ${state?.ok ? "text-mint-dark" : "text-error-ink"}`}>
      {state?.message}
    </p>
  );
}

export function DetailsForm({ initial }: { initial: Values }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveDetails, null);
  const v = state?.values ?? initial;
  const e = state?.errors ?? {};
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="fullName" autoComplete="name" defaultValue={v.fullName} error={e.fullName} hint="Printed on your certificates." />
        <Field label="Name on your e-bib" name="bibName" maxLength={20} defaultValue={v.bibName} error={e.bibName} />
        <Field label="Email" type="email" defaultValue={initial.email} readOnly />
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e.phone} hint="You can log in with it." />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="sm" disabled={pending}>
          Save details
        </Button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function AddressForm({ initial }: { initial: Values }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveAddress, null);
  const v = state?.values ?? initial;
  const e = state?.errors ?? {};
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Recipient’s name" name="fullName" autoComplete="name" defaultValue={v.fullName} error={e.fullName} />
        <Field label="Recipient’s mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e.phone} />
      </div>
      <AddressFields values={v} errors={e} />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="sm" disabled={pending}>
          Save address
        </Button>
        <Result state={state} />
      </div>
    </form>
  );
}

/** Typing the email is the confirmation: this can't be undone. */
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<SaveState, FormData>(deleteAccount, null);
  return (
    <form action={action} noValidate className="flex max-w-[420px] flex-col gap-4">
      <Field label="Type your email to confirm" name="email" type="email" autoComplete="off" error={state?.errors?.email} />
      <Button type="submit" size="sm" variant="outline" disabled={pending} className="w-fit">
        {pending ? "Deleting…" : "Delete my account for good"}
      </Button>
    </form>
  );
}
