"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

const KEY = "streion-analytics";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "ask";
  } catch {
    return "no"; // storage is blocked: don't count, and don't ask on every page
  }
}
function choose(value: "yes" | "no") {
  localStorage.setItem(KEY, value);
  listeners.forEach((l) => l());
}

type Insights = ((...args: unknown[]) => void) | undefined;

/** Vercel Web Analytics, started only after "Allow". Private pages are never counted, and addresses lose their query. */
function startAnalytics() {
  if (document.querySelector("script[data-streion-analytics]")) return;
  const w = window as unknown as { va?: Insights; vaq?: unknown[] };
  w.va ??= (...args: unknown[]) => void (w.vaq ??= []).push(args);
  w.va("beforeSend", (event: { url: string }) => {
    const url = new URL(event.url);
    return /^\/(dashboard|admin|checkout|dev|auth|verify|reset)/.test(url.pathname) ? null : { ...event, url: url.origin + url.pathname };
  });
  const script = document.createElement("script");
  script.src = "/_vercel/insights/script.js";
  script.defer = true;
  script.dataset.streionAnalytics = "";
  document.head.append(script);
}

/** Asks before counting visits. Shown only when analytics are switched on (NEXT_PUBLIC_ANALYTICS=1). */
export function CookieNotice({ enabled }: { enabled: boolean }) {
  const choice = useSyncExternalStore(subscribe, read, () => "no");
  useEffect(() => {
    if (enabled && choice === "yes") startAnalytics();
  }, [enabled, choice]);
  if (!enabled || choice !== "ask") return null;
  return (
    <section aria-label="Visit counting" className="fixed right-4 bottom-4 left-4 z-50 flex max-w-[460px] flex-col gap-4 rounded-card border border-line bg-white p-5 shadow-[0_18px_50px_-20px_rgba(19,32,59,0.5)] sm:left-auto">
      <p className="text-[14px] leading-5">
        May we count your visit? It helps us see which pages are useful. We never sell this data or use it for ads.{" "}
        <Link href="/privacy#cookies" className="font-semibold text-link underline">
          Privacy policy
        </Link>
      </p>
      <div className="flex gap-2.5">
        <Button size="sm" onClick={() => choose("yes")}>
          Allow
        </Button>
        <Button size="sm" variant="outline" onClick={() => choose("no")}>
          No thanks
        </Button>
      </div>
    </section>
  );
}
