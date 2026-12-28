"use client";

import { useActionState, useRef, useState } from "react";
import { sendProof, startUpload, type ProofState } from "@/app/(dashboard)/proof-actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FilePicker, uploadImage } from "@/components/ui/FilePicker";
import { FilterChips } from "@/components/ui/FilterChips";
import { keepFields } from "@/lib/keep-fields";

/** One activity at a time: a link, or a screenshot that goes straight to private storage. */
export function ProofForm({ registrationId, minDate, maxDate, uploads }: { registrationId: string; minDate: string; maxDate: string; uploads: boolean }) {
  const [state, action, pending] = useActionState<ProofState, FormData>(submit, null);
  const [kind, setKind] = useState("link");
  const file = useRef<HTMLInputElement>(null);
  const v = state?.values ?? {};
  const e = state?.errors ?? {};

  async function submit(previous: ProofState, fd: FormData): Promise<ProofState> {
    if (kind === "screenshot") {
      const values = { url: "", distance: String(fd.get("distance") ?? ""), date: String(fd.get("date") ?? "") };
      const uploaded = await uploadImage(file.current?.files?.[0], startUpload);
      if ("error" in uploaded) return { ok: false, errors: { file: uploaded.error }, values };
      fd.set("path", uploaded.path);
    }
    fd.set("kind", kind);
    return sendProof(registrationId, previous, fd);
  }

  return (
    // A new key empties the fields after each activity that is sent.
    <form key={state?.ok ? state.sentAt : "form"} onSubmit={keepFields(action)} noValidate className="flex flex-col gap-5">
      {uploads ? (
        <FilterChips
          label="Kind of proof"
          mode="single"
          value={[kind]}
          onChange={(next) => setKind(next[0])}
          options={[
            { value: "link", label: "Paste a link (recommended)", icon: "sync" },
            { value: "screenshot", label: "Upload a screenshot", icon: "image" },
          ]}
        />
      ) : null}
      {kind === "link" ? (
        <Field
          label="Activity link"
          name="url"
          type="url"
          icon="sync"
          placeholder="https://www.strava.com/activities/…"
          defaultValue={v.url}
          error={e.url}
          hint="Strava, Garmin Connect or Nike Run Club. Make sure the activity isn’t private."
        />
      ) : (
        <FilePicker label="Choose a screenshot" inputRef={file} error={e.file} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Distance in km" name="distance" inputMode="decimal" placeholder="10.2" defaultValue={v.distance} error={e.distance} />
        <Field label="Date of the activity" name="date" type="date" min={minDate} max={maxDate} defaultValue={v.date} error={e.date} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Submit proof"}
        </Button>
        <p role="status" className={`text-small ${state?.ok ? "text-mint-dark" : "text-error-ink"}`}>
          {state?.message}
        </p>
      </div>
    </form>
  );
}
