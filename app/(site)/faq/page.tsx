import type { Metadata } from "next";
import Link from "next/link";
import { FaqSearch, type FaqTopic } from "@/components/faq/FaqBrowser";
import { Button } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { getFaq } from "@/lib/queries";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about Streion virtual runs: taking part, proof, medals and shipping, payments, teams and the collection.",
};

const TOPIC_ICONS: Record<string, IconName> = {
  "Getting started": "user",
  "Distance and tracking": "activity",
  "Medals and shipping": "truck",
  "Payments and refunds": "card",
  "Teams and offices": "users",
  "The collection": "board",
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default async function FaqPage() {
  const faq = await getFaq();
  const topics: FaqTopic[] = [];
  for (const q of faq) {
    let t = topics.find((x) => x.topic === q.topic);
    if (!t) {
      t = { topic: q.topic, slug: slugify(q.topic), icon: TOPIC_ICONS[q.topic] ?? "help", items: [] };
      topics.push(t);
    }
    t.items.push({ question: q.question, answer: q.answer });
  }

  const sidebar = (
    <aside className="flex flex-col gap-8 lg:sticky lg:top-6">
      <nav aria-label="Topics" className="hidden lg:block">
        <p className="text-[13px] font-semibold text-ink-2">Topics</p>
        <ul className="mt-3 flex flex-col gap-1">
          {topics.map((t) => (
            <li key={t.slug}>
              <a href={`#${t.slug}`} className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-medium text-ink-2 hover:bg-mist hover:text-ink">
                <Icon name={t.icon} size={20} />
                {t.topic}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="rounded-card bg-ink p-6 text-white">
        <h2 className="font-heading text-[22px] leading-7 text-white">Still stuck?</h2>
        <p className="mt-2 text-[14px] leading-5 text-night-ink">Message the team and include your registration ID if you have one.</p>
        {SITE.social.whatsapp ? (
          <Button href={SITE.social.whatsapp} variant="secondary" size="sm" icon="whatsapp" className="mt-5 w-full">
            Chat on WhatsApp
          </Button>
        ) : null}
        <Button href="/contact" variant={SITE.social.whatsapp ? "outlineOnDark" : "secondary"} size="sm" className="mt-3 w-full">
          Contact us
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="bg-[linear-gradient(180deg,#D7EAFB_0px,#F6F9FC_420px)]">
      <div className="mx-auto max-w-content px-5 pt-14 pb-20 text-center xl:px-0">
        <p className="text-[15px] font-semibold text-ink-2">Help centre</p>
        <h1 className="mt-3 font-heading text-[40px] leading-[46px] font-bold tracking-[-1.2px] md:text-h1">
          Questions, <Highlight>answered</Highlight>
        </h1>
        <p className="mt-3 text-[18px] text-ink-2">Search, or browse by topic below.</p>

        <FaqSearch topics={topics} sidebar={sidebar} />

        <section
          className="mt-20 flex flex-col gap-5 rounded-panel bg-mist px-7 py-8 text-left md:flex-row md:items-center md:justify-between"
          aria-labelledby="fine-print"
        >
          <div>
            <h2 id="fine-print" className="font-heading text-[22px] leading-7">
              Looking for the fine print?
            </h2>
            <p className="mt-1 text-[15px] text-ink-2">Read the full policies before you register.</p>
          </div>
          <ul className="flex flex-wrap gap-2.5">
            {[
              ["Terms", "/terms"],
              ["Shipping policy", "/shipping-policy"],
              ["Privacy", "/privacy"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold hover:border-ink-3">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
