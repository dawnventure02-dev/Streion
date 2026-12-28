"use client";

import { useOptimistic, useTransition } from "react";
import { saveSetting, type Setting } from "@/app/(dashboard)/actions";

/** An on/off switch that saves as soon as it changes. */
export function Toggle({ name, on, children }: { name: Setting; on: boolean; children: string }) {
  const [shown, show] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-center gap-3.5 text-[15px]">
      <input
        type="checkbox"
        role="switch"
        checked={shown}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            show(next);
            await saveSetting(name, next);
          });
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-[26px] w-11 shrink-0 rounded-full bg-line transition-colors after:absolute after:top-[3px] after:left-[3px] after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-ink peer-checked:after:translate-x-[18px] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link"
      />
      {children}
    </label>
  );
}
