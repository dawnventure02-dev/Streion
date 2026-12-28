"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { placeOrder, type CheckoutState, type CheckoutTarget } from "@/app/(checkout)/actions";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { TSHIRT_SIZES } from "@/lib/checkout-rules";
import { formatRupees } from "@/lib/format";
import { AddressFields } from "./AddressFields";
import { RazorpayWindow } from "./RazorpayWindow";

export type SummaryLine = { label: string; note?: string; pricePaise: number };

/** Runner details, address, agreement and the order summary (design 09). The server decides every amount. */
export function CheckoutForm({
  target,
  initial,
  lines,
  needs,
  yourOrder,
  shippingNote,
}: {
  target: CheckoutTarget;
  initial: Record<string, string>;
  lines: SummaryLine[];
  needs: { bib: boolean; tshirt: boolean; adult: boolean };
  /** The first card: what is being bought. */
  yourOrder: ReactNode;
  shippingNote: string;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder.bind(null, target), null);
  const v = state?.values ?? initial;
  const e = state?.fieldErrors ?? {};
  const total = lines.reduce((n, l) => n + l.pricePaise, 0);
  const busy = pending || Boolean(state?.payment);

  return (
    <form action={action} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-[60px]">
      <div className="flex flex-col gap-6">
        {yourOrder}
        <Card step={2} title="Runner details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="fullName" autoComplete="name" defaultValue={v.fullName} error={e.fullName} hint="As it should appear on your certificate and parcel." />
            {needs.bib ? <Field label="Name on your e-bib" name="bibName" maxLength={20} defaultValue={v.bibName} error={e.bibName} /> : null}
            <Field label="Email" type="email" defaultValue={initial.email} readOnly />
            <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e.phone} hint="For the courier." />
          </div>
          {needs.tshirt ? (
            <fieldset className="mt-6">
              <legend className="text-[14px] leading-5 font-semibold">T-shirt size</legend>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {TSHIRT_SIZES.map((s) => (
                  <label key={s} className="grid h-12 min-w-[60px] cursor-pointer place-items-center rounded-input border-[1.2px] border-line bg-white px-3 text-[15px] font-medium has-checked:border-ink has-checked:bg-pastel has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
                    <input type="radio" name="tshirtSize" value={s} defaultChecked={v.tshirtSize === s} className="sr-only" />
                    {s}
                  </label>
                ))}
              </div>
              {e.tshirtSize ? <p className="mt-2 text-caption text-error-ink">{e.tshirtSize}</p> : null}
            </fieldset>
          ) : null}
        </Card>
        <Card step={3} title="Where should we send it?">
          <AddressFields values={v} errors={e} />
          <p className="mt-5 flex items-center gap-2 text-[14px] text-ink-2">
            <Icon name="truck" size={18} className="shrink-0 text-mint-dark" />
            {shippingNote}
          </p>
        </Card>
        <Card step={4} title={total ? "Agree and pay" : "Agree and register"}>
          <div className="flex flex-col gap-4">
            <Checkbox name="terms" defaultChecked={v.terms === "on"} error={e.terms}>
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-link underline">
                Terms
              </Link>
              , including no returns or refunds, and to the{" "}
              <Link href="/privacy" target="_blank" className="text-link underline">
                Privacy policy
              </Link>
              .
            </Checkbox>
            {needs.adult ? (
              <Checkbox name="adult" defaultChecked={v.adult === "on"} error={e.adult}>
                I am 18 or older
              </Checkbox>
            ) : null}
          </div>
          {total ? <p className="mt-5 text-[14px] leading-5 text-ink-2">Next, choose UPI, card or net banking in Razorpay’s secure window.</p> : null}
        </Card>
      </div>

      <aside className="rounded-card border border-line bg-white p-7 lg:sticky lg:top-6" aria-labelledby="summary-title">
        <h2 id="summary-title" className="text-h4">
          Order summary
        </h2>
        <ul className="mt-5 flex flex-col gap-4 text-[15px]">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-4">
              <span>
                {l.label}
                {l.note ? <span className="block text-[13px] text-ink-2">{l.note}</span> : null}
              </span>
              <span className="font-medium">{formatRupees(l.pricePaise)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4">
            <span>Shipping</span>
            <span className="font-semibold text-mint-dark">Free</span>
          </li>
        </ul>
        <div className="mt-6 flex items-start justify-between border-t border-line pt-6">
          <span className="text-label">Total</span>
          <span className="text-right">
            <span className="block font-heading text-[30px] leading-9 font-bold tracking-[-0.8px]">{formatRupees(total)}</span>
            <span className="text-[13px] text-ink-2">Includes GST</span>
          </span>
        </div>
        <Button type="submit" size="lg" icon="lock" disabled={busy} className="mt-5 w-full">
          {pending ? "One moment…" : total ? `Pay ${formatRupees(total)}` : "Confirm my registration"}
        </Button>
        <div className="mt-3 min-h-5">
          {state?.payment ? <RazorpayWindow payment={state.payment} /> : <p role="alert" className="text-small text-error-ink">{state?.error}</p>}
        </div>
        <ul className="mt-3 flex flex-col gap-3 text-[13px] text-ink-2">
          <li className="flex items-center gap-2.5">
            <Icon name="shield" size={18} />
            Payments are encrypted and secure
          </li>
          <li className="flex items-center gap-2.5">
            <Icon name="refund" size={18} />
            All registrations are final: no returns or refunds
          </li>
        </ul>
      </aside>
    </form>
  );
}

export function Card({ step, title, action, children }: { step: number | "done"; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-5 sm:p-8">
      <div className="mb-6 flex items-center gap-4">
        <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-bold ${step === "done" ? "bg-mint text-mint-dark" : "bg-pastel"}`}>
          {step === "done" ? <Icon name="check" size={18} strokeWidth={2.2} /> : step}
        </span>
        <h2 className="flex-1 text-[22px] leading-7">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
