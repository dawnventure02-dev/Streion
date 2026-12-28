"use client";

import { useActionState, useRef, useTransition } from "react";
import type { SaveState } from "@/app/(dashboard)/actions";
import { startUpload } from "@/app/(dashboard)/proof-actions";
import { sendPhoto, sendReview, takeDown } from "@/app/(dashboard)/share-actions";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field, SelectField } from "@/components/ui/Field";
import { FilePicker, uploadImage } from "@/components/ui/FilePicker";
import { TextArea } from "@/components/ui/TextArea";
import { PHOTO_CATEGORIES } from "@/lib/community/rules";
import { keepFields } from "@/lib/keep-fields";
import { StarShape } from "./Stars";

const text = (fd: FormData) => Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));

export function ReviewForm({ registrationId, uploads }: { registrationId: string; uploads: boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<SaveState, FormData>(async (_prev, fd) => {
    const picked = file.current?.files?.[0];
    if (picked) {
      const uploaded = await uploadImage(picked, startUpload);
      if ("error" in uploaded) return { ok: false, errors: { file: uploaded.error }, values: text(fd) };
      fd.set("path", uploaded.path);
    }
    return sendReview(registrationId, fd);
  }, null);
  const v = state?.values ?? {};
  const e = state?.errors ?? {};
  return (
    <form onSubmit={keepFields(action)} noValidate className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-[14px] font-semibold">Your rating</legend>
        {/* Highest first in the page and reversed on screen, so one CSS rule can light every star up to the chosen one. */}
        <div className="flex w-fit flex-row-reverse gap-1 [&>label:has(input:checked)_svg]:fill-[#E0A030] [&>label:has(input:checked)~label_svg]:fill-[#E0A030]">
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n} className="cursor-pointer rounded-md p-0.5 has-focus-visible:outline-3 has-focus-visible:outline-link">
              <input type="radio" name="stars" value={n} defaultChecked={v.stars === String(n)} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} className="sr-only" />
              <StarShape on={false} size={30} />
            </label>
          ))}
        </div>
        {e.stars ? <p className="mt-1 text-caption text-error-ink">{e.stars}</p> : null}
      </fieldset>
      <TextArea label="Your review" name="text" maxLength={1000} defaultValue={v.text} error={e.text} />
      <Field label="Your city (optional)" name="city" defaultValue={v.city} error={e.city} />
      {uploads ? <FilePicker label="Add a photo (optional)" inputRef={file} error={e.file} /> : null}
      <p className="text-[14px] text-ink-2">Your review shows publicly with your first name and last initial, once we’ve checked it.</p>
      <Submit pending={pending} label="Send review" state={state} />
    </form>
  );
}

export function PhotoForm({ runs }: { runs: readonly { eventId: string; title: string }[] }) {
  const file = useRef<HTMLInputElement>(null);
  const sent = useRef(0);
  const [state, action, pending] = useActionState<SaveState, FormData>(async (_prev, fd) => {
    const uploaded = await uploadImage(file.current?.files?.[0], startUpload);
    if ("error" in uploaded) return { ok: false, errors: { file: uploaded.error }, values: text(fd) };
    fd.set("path", uploaded.path);
    const result = await sendPhoto(fd);
    if (result?.ok) sent.current += 1;
    return result ? { ...result, values: { ...result.values, sent: String(sent.current) } } : result;
  }, null);
  const v = state?.ok ? {} : (state?.values ?? {});
  const e = state?.errors ?? {};
  return (
    <form key={state?.ok ? state.values?.sent : "form"} onSubmit={keepFields(action)} noValidate className="flex flex-col gap-5">
      <FilePicker label="Choose a photo" inputRef={file} error={e.file} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="What does it show?" name="category" defaultValue={v.category ?? ""} error={e.category} options={[{ value: "", label: "Choose one" }, ...PHOTO_CATEGORIES]} />
        <SelectField label="Which run?" name="eventId" defaultValue={v.eventId ?? runs[0]?.eventId} options={runs.map((r) => ({ value: r.eventId, label: r.title }))} />
      </div>
      <Field label="Caption" name="caption" maxLength={60} placeholder="Marine Drive at 6 am" defaultValue={v.caption} error={e.caption} />
      <Checkbox name="consent" error={e.consent}>
        Show this photo in the public gallery, with my first name and last initial. Everyone in it has agreed.
      </Checkbox>
      <Submit pending={pending} label="Send photo" state={state} />
    </form>
  );
}

function Submit({ pending, label, state }: { pending: boolean; label: string; state: SaveState }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : label}
      </Button>
      <p role="status" className={state?.ok ? "text-small text-mint-dark" : "text-small text-error-ink"}>
        {state?.message}
      </p>
    </div>
  );
}

export function TakeDown({ kind, id }: { kind: "review" | "photo"; id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => window.confirm("Delete this? It can’t be undone.") && start(() => takeDown(kind, id))}>
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
