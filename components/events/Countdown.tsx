"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";

/** Days, hours, minutes and seconds until `target`, never negative. */
export function countdownParts(target: Date, now: number) {
  const total = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
    done: total === 0,
  };
}

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const nowInSeconds = () => Math.floor(Date.now() / 1000) * 1000;
const noTimeOnServer = () => null;

/**
 * A live countdown. The server renders dashes (the time is only known in the browser), so the
 * prerendered page stays the same for everyone and the numbers fill in after hydration.
 */
export function Countdown({ target, label, tone = "light", className }: { target: Date | string; label: string; tone?: "light" | "dark"; className?: string }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, noTimeOnServer);
  const parts = now === null ? null : countdownParts(new Date(target), now);
  const cells: [string, number | undefined][] = [
    ["days", parts?.days],
    ["hrs", parts?.hours],
    ["min", parts?.minutes],
    ["sec", parts?.seconds],
  ];
  return (
    <div className={className}>
      <p className={cn("text-[13px] font-semibold", tone === "dark" ? "text-night-ink" : "text-ink-2")}>{label}</p>
      <dl className="mt-2 flex gap-2" aria-live="off">
        {cells.map(([unit, value]) => (
          <div
            key={unit}
            className={cn(
              "flex w-[60px] flex-col items-center rounded-input py-2",
              tone === "dark" ? "bg-white/10 text-white" : "bg-white text-ink ring-1 ring-line",
            )}
          >
            <dd className="font-heading text-[24px] leading-7 font-bold tabular-nums">
              {value === undefined ? "–" : String(value).padStart(2, "0")}
            </dd>
            <dt className={cn("text-[11px] font-semibold", tone === "dark" ? "text-night-ink" : "text-ink-2")}>{unit}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}
