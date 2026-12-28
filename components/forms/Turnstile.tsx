"use client";

import { useEffect, useRef } from "react";

type Widget = { render: (el: HTMLElement, options: { sitekey: string }) => string; reset: (id: string) => void; remove: (id: string) => void };
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const widget = () => (window as unknown as { turnstile?: Widget }).turnstile;

let loading: Promise<void> | null = null;
function load(): Promise<void> {
  if (widget()) return Promise.resolve();
  return (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("Turnstile did not load"));
    };
    document.head.append(script);
  }));
}

/** The bot check (Cloudflare Turnstile). Renders nothing until its site key is set. `answer` is the last form answer: each token works once. */
export function Turnstile({ answer }: { answer: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  useEffect(() => {
    if (!SITE_KEY) return;
    let gone = false;
    load().then(
      () => {
        if (!gone && box.current) id.current = widget()!.render(box.current, { sitekey: SITE_KEY });
      },
      () => {}, // the server then refuses the form with a clear message
    );
    return () => {
      gone = true;
      if (id.current) widget()?.remove(id.current);
      id.current = null;
    };
  }, []);
  useEffect(() => {
    if (answer && id.current) widget()?.reset(id.current);
  }, [answer]);
  return SITE_KEY ? <div ref={box} className="min-h-[65px]" /> : null;
}
