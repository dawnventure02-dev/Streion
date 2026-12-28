"use client";

import { useActionState, useRef, useState } from "react";
import { sendProof, startUpload, type ProofState } from "@/app/(dashboard)/proof-actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import { Icon } from "@/components/ui/Icon";

const MAX_BYTES = 10 * 1024 * 1024;

/** One activity at a time: a link, or a screenshot that goes straight to private storage. */
export function ProofForm({ registrationId, minDate, maxDate, uploads }: { registrationId: string; minDate: string; maxDate: string; uploads: boolean }) {
  const [state, action, pending] = useActionState<ProofState, FormData>(submit, null);
  const [kind, setKind] = useState("link");
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const v = state?.values ?? {};
  const e = state?.errors ?? {};

  async function submit(previous: ProofState, fd: FormData): Promise<ProofState> {
    const values = { url: String(fd.get("url") ?? ""), distance: String(fd.get("distance") ?? ""), date: String(fd.get("date") ?? "") };
    fd.delete("file");
    if (kind === "screenshot") {
      if (!file) return { ok: false, errors: { file: "Choose a screenshot first." }, values };
      if (file.size > MAX_BYTES) return { ok: false, errors: { file: "This file is over 10 MB. Choose a smaller one." }, values };
      try {
        const upload = await startUpload();
        if (!upload.ok) return { ok: false, errors: { file: upload.error }, values };
        const response = await fetch(upload.url, { method: "PUT", body: file, headers: { "Content-Type": file.type || "application/octet-stream" } });
        if (!response.ok) throw new Error("upload failed");
        fd.set("path", upload.path);
      } catch {
        return { ok: false, errors: { file: "The upload didn’t finish. Check your connection and try again." }, values };
      }
    }
    fd.set("kind", kind);
    const result = await sendProof(registrationId, previous, fd);
    if (result?.ok) {
      setFile(null);
      if (input.current) input.current.value = "";
    }
    return result;
  }

  return (
    // A new key empties the fields after each activity that is sent.
    <form key={state?.ok ? state.sentAt : "form"} action={action} noValidate className="flex flex-col gap-5">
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
        <div className="flex flex-col gap-2">
          <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-input border-2 border-dashed border-pastel-deep bg-mist px-4 py-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
            <Icon name="upload" size={24} />
            <span className="font-semibold break-all">{file ? file.name : "Choose a screenshot"}</span>
            <span className="text-caption text-ink-2">JPG, PNG or HEIC, up to 10 MB</span>
            <input ref={input} type="file" name="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" className="sr-only" onChange={(ev) => setFile(ev.target.files?.[0] ?? null)} />
          </label>
          {e.file ? <p className="text-caption text-error-ink">{e.file}</p> : null}
        </div>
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
