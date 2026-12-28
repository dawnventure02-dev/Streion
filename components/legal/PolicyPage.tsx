import Link from "next/link";
import type { ReactNode } from "react";
import { PageIntro } from "@/components/layout/PageIntro";
import { formatDateOnly } from "@/lib/format";
import { LEGAL_UPDATED } from "@/lib/legal";

export type PolicySection = { id: string; title: string; body: ReactNode; /** Drawn as is, without a number (the refunds block). */ plain?: boolean };

const POLICIES = [
  { href: "/terms", label: "Terms and conditions" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/shipping-policy", label: "Shipping policy" },
];

/** Design 12: contents on the left, numbered sections on the right. Used by all three policies. */
export function PolicyPage({ title, intro, path, sections }: { title: string; intro: string; path: string; sections: PolicySection[] }) {
  let n = 0;
  const numbered = sections.map((s) => ({ ...s, label: s.plain ? s.title : `${++n}. ${s.title}` }));
  return (
    <PageIntro eyebrow="Legal" title={title} intro={`Last updated ${formatDateOnly(LEGAL_UPDATED)}. ${intro}`}>
      <div className="mt-14 grid gap-12 lg:grid-cols-[300px_minmax(0,760px)] lg:gap-16">
        <aside className="flex flex-col gap-6 self-start lg:sticky lg:top-6">
          <nav aria-label="On this page">
            <p className="text-[14px] font-semibold text-ink-2">On this page</p>
            <ul className="mt-3 flex flex-col">
              {numbered.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className={s.plain ? "block rounded-xl bg-pastel px-3 py-2.5 text-[14px] font-semibold" : "block rounded-xl px-3 py-2.5 text-[14px] font-medium text-ink-2 hover:bg-mist hover:text-ink"}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="rounded-card bg-mist p-5 text-[14px]">
            <p className="font-semibold">Also read</p>
            <ul className="mt-2 flex flex-col gap-2">
              {POLICIES.filter((p) => p.href !== path).map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="font-semibold text-link underline">
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <article className="flex flex-col gap-12">
          {numbered.map((s) =>
            s.plain ? (
              <div key={s.id}>{s.body}</div>
            ) : (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-6">
                <h2 id={`${s.id}-title`} className="text-[24px] leading-8">
                  {s.label}
                </h2>
                <div className="mt-3 flex flex-col gap-3 text-[17px] leading-7 text-ink-2 [&_ul]:list-disc [&_ul]:pl-6">{s.body}</div>
              </section>
            ),
          )}
          <p className="rounded-card bg-mist px-6 py-4 text-[14px] text-ink-2">This is a draft under legal review. It will be final before registrations open.</p>
        </article>
      </div>
    </PageIntro>
  );
}

export function PolicyLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-link underline">
      {children}
    </Link>
  );
}
