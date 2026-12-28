"use client";

import { useActionState, useRef } from "react";
import { sendDamageReport, type SaveState } from "@/app/(dashboard)/actions";
import { startUpload } from "@/app/(dashboard)/proof-actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FilePicker, uploadImage } from "@/components/ui/FilePicker";
import { keepFields } from "@/lib/keep-fields";

export function DamageForm({ shipmentId }: { shipmentId: string }) {
  const file = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<SaveState, FormData>(async (_prev, fd) => {
    const values = { note: String(fd.get("note") ?? "") };
    const uploaded = await uploadImage(file.current?.files?.[0], startUpload);
    if ("error" in uploaded) return { ok: false, errors: { file: uploaded.error }, values };
    return sendDamageReport(shipmentId, uploaded.path, values.note);
  }, null);
  return (
    <details className="mt-6 border-t border-line pt-4">
      <summary className="cursor-pointer text-[14px] font-semibold">It arrived damaged</summary>
      <form onSubmit={keepFields(action)} noValidate className="mt-4 flex flex-col gap-4">
        <p className="text-[14px] text-ink-2">Report it within 48 hours of delivery and we’ll send a replacement.</p>
        <Field label="What’s wrong?" name="note" maxLength={300} defaultValue={state?.values?.note} error={state?.errors?.note} />
        <FilePicker label="Choose a photo of the damage" inputRef={file} error={state?.errors?.file} />
        <Button type="submit" size="sm" disabled={pending} className="w-fit">
          {pending ? "Sending…" : "Report the damage"}
        </Button>
        {state?.message ? <p role="alert" className="text-small text-error-ink">{state.message}</p> : null}
      </form>
    </details>
  );
}
