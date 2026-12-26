import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { authMode } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Local outbox", robots: { index: false } };

/**
 * Local development only: the emails the auth stand-in would have sent (codes and reset links).
 * With Supabase configured this page does not exist.
 */
export default function OutboxPage() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-12">
      <h1 className="font-heading text-h3">Local outbox</h1>
      <p className="mt-2 text-small text-ink-2">Emails from the local auth stand-in, newest first. They vanish when the server restarts.</p>
      <Suspense fallback={<p className="mt-8 text-ink-2">Loading…</p>}>
        <Mails />
      </Suspense>
    </main>
  );
}

async function Mails() {
  await connection();
  if (authMode() !== "local") notFound();
  const { localOutbox } = await import("@/lib/auth/local");
  const mails = localOutbox();
  if (mails.length === 0) return <p className="mt-8 text-ink-2">Nothing yet.</p>;
  return (
    <ol className="mt-8 flex flex-col gap-4">
      {mails.map((m, i) => (
        <li key={i} data-testid="outbox-mail" className="rounded-card border border-line bg-white p-5">
          <p className="text-caption text-ink-2">
            To <span data-testid="outbox-to">{m.to}</span> · {m.sentAt.toLocaleTimeString("en-IN")}
          </p>
          <p className="mt-1 font-semibold">{m.subject}</p>
          <p data-testid="outbox-body" className="mt-2 text-small break-all">
            {linkify(m.body)}
          </p>
        </li>
      ))}
    </ol>
  );
}

function linkify(body: string) {
  return body.split(/(https?:\/\/\S+)/).map((part, i) =>
    part.startsWith("http") ? (
      <a key={i} href={part} className="text-link underline">
        {part}
      </a>
    ) : (
      part
    ),
  );
}
