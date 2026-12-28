"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

/** Shown when a page crashes. The digest matches the server's log entry; it says nothing about the cause. */
export function ErrorMessage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-center px-5 py-24 text-center">
      <h1 className="text-[40px] leading-[46px] tracking-[-1.2px]">Something went wrong</h1>
      <p className="mt-4 text-[18px] text-ink-2">It’s our fault, not yours. Try again, and if it keeps happening, tell us what you were doing.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/contact" variant="outline">
          Contact us
        </Button>
      </div>
      {digest ? <p className="mt-6 text-[13px] text-ink-2">Reference: {digest}</p> : null}
    </div>
  );
}
