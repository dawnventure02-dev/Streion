"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FaqItem } from "@/components/ui/FaqItem";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

export type FaqTopic = { topic: string; slug: string; icon: IconName; items: { question: string; answer: string }[] };

/**
 * The search box (under the hero), then the sidebar and the grouped questions side by side.
 * Questions filter as you type; matches open so the answer is visible.
 */
export function FaqSearch({ topics, sidebar }: { topics: FaqTopic[]; sidebar: ReactNode }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return topics
      .map((t) => ({
        ...t,
        items: t.items.filter((q) => words.every((w) => `${q.question} ${q.answer}`.toLowerCase().includes(w))),
      }))
      .filter((t) => t.items.length > 0);
  }, [topics, query]);
  const total = shown.reduce((n, t) => n + t.items.length, 0);

  return (
    <>
      <label className="mx-auto mt-8 flex h-14 max-w-[600px] items-center gap-3 rounded-input border-[1.2px] border-line bg-white px-5 focus-within:border-link">
        <Icon name="search" size={20} strokeWidth={1.8} className="text-ink-3" />
        <span className="sr-only">Search questions</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search, for example “shipping” or “treadmill”"
          className="h-full w-full bg-transparent text-[16px] placeholder:text-ink-3 focus:outline-none"
        />
      </label>

      <div className="mt-16 grid gap-12 text-left lg:grid-cols-[280px_1fr] lg:gap-16">
        <div className="order-last lg:order-none">{sidebar}</div>
        <div>
          {query ? (
            <p className="mb-6 text-[14px] text-ink-2" role="status">
              {total === 0 ? "No questions match. Try another word, or contact us." : `${total} ${total === 1 ? "question" : "questions"} found`}
            </p>
          ) : null}
          <div className="flex flex-col gap-14">
            {shown.map((t) => (
              <section key={t.slug} id={t.slug} aria-labelledby={`${t.slug}-title`} className="scroll-mt-6">
                <h2 id={`${t.slug}-title`} className="font-heading text-[26px] leading-8">
                  {t.topic}
                </h2>
                <div className="mt-5 flex flex-col gap-3">
                  {t.items.map((q, i) => (
                    <FaqItem key={q.question} question={q.question} answer={q.answer} open={Boolean(query) || i === 0} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
