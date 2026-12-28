"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/ui/Field";
import type { FieldErrors } from "@/lib/checkout-rules";
import { INDIAN_STATES, isPincode } from "@/lib/india";

const STATE_OPTIONS = [{ value: "", label: "Choose" }, ...INDIAN_STATES.map((s) => ({ value: s, label: s }))];

/** Street, landmark, PIN code, city and state. A full PIN code fills in the city and state. */
export function AddressFields({ values: v, errors: e }: { values: Record<string, string>; errors: FieldErrors }) {
  const [city, setCity] = useState(v.city ?? "");
  const [state, setState] = useState(v.state ?? "");

  async function lookUp(pin: string) {
    if (!isPincode(pin)) return;
    try {
      const found = (await (await fetch(`/api/pincode/${pin}`)).json()) as { city: string; state: string } | null;
      if (!found) return;
      setCity(found.city);
      setState(found.state);
    } catch {
      // No lookup: the runner types the city and state.
    }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <Field className="sm:col-span-3" label="House, building and street" name="line1" autoComplete="address-line1" defaultValue={v.line1} error={e.line1} placeholder="Flat 12, Sea View Apartments, Linking Road" />
      <Field className="sm:col-span-3" label="Area and landmark (optional)" name="landmark" autoComplete="address-line2" defaultValue={v.landmark} error={e.landmark} placeholder="Near Khar station" />
      <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={7} defaultValue={v.pincode} error={e.pincode} onChange={(ev) => void lookUp(ev.target.value.replace(/\s/g, ""))} />
      <Field label="City" name="city" autoComplete="address-level2" value={city} onChange={(ev) => setCity(ev.target.value)} error={e.city} />
      <SelectField label="State" name="state" autoComplete="address-level1" value={state} onChange={(ev) => setState(ev.target.value)} options={STATE_OPTIONS} error={e.state} />
    </div>
  );
}
