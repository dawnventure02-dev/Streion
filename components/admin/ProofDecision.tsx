"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { decideProof } from "@/app/(admin)/actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import type { AdminState } from "./AdminForm";
import { TextArea } from "@/components/ui/TextArea";

/** Approve (A), ask for a clearer photo (C) or reject (R). The last two need a reason, which the runner gets by email. */
export function ProofDecision({ proofId, distance }: { proofId: string; distance: number }) {
  const [state, run, pending] = useActionState<AdminState, FormData>(decideProof.bind(null, proofId), null);
  const form = useRef<HTMLFormElement>(null);

  function decide(status: string) {
    if (!form.current || pending) return;
    const fd = new FormData(form.current);
    fd.set("status", status);
    startTransition(() => run(fd));
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // A held key repeats, and would decide the next proof before anyone has seen it.
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const status = { a: "approved", c: "needs_clearer_photo", r: "rejected" }[e.key.toLowerCase()];
      if (status) decide(status);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <form ref={form} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
      <Field label="Distance the proof shows, in km" name="distance" inputMode="decimal" defaultValue={String(distance)} hint="Correct it if the runner typed something else." />
      <TextArea label="Reason (needed unless you approve)" name="reason" rows={3} />
      <div className="flex flex-wrap gap-2.5">
        <Button size="sm" icon="check" disabled={pending} onClick={() => decide("approved")}>
          Approve (A)
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => decide("needs_clearer_photo")}>
          Clearer photo (C)
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => decide("rejected")}>
          Reject (R)
        </Button>
      </div>
      {state ? (
        <p role="status" className={state.ok ? "text-small text-mint-dark" : "text-small text-error-ink"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
