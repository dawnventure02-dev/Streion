import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getDb } from "@/db";
import { formatDateOnly, formatDateRange } from "@/lib/format";
import { passesTaken } from "@/lib/orders/orders";
import { PASSES, passSale, SEASON_ORDER, type PassKind } from "@/lib/passes";
import { REGIONS } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Season passes",
  description: "One pass for the whole Sunrise to Starlight season: register for each regional run as it opens.",
};

const KINDS: PassKind[] = ["founders_pass", "series_pass"];
const regionName = (slug: string) => REGIONS.find((r) => r.slug === slug)!.name;

/** Prices never show here: they appear at checkout, like every other price. */
export default function PassesPage() {
  return (
    <div className="bg-[linear-gradient(180deg,#D7EAFB_0px,#F6F9FC_420px)]">
      <div className="mx-auto max-w-content px-5 pt-14 pb-24 xl:px-0">
        <h1 className="max-w-[760px] text-[40px] leading-[46px] tracking-[-1.2px] md:text-h1">One pass, the whole season</h1>
        <p className="mt-5 max-w-[620px] text-body-lg text-ink-2">Pay for your entries once. Then register for each regional run as it opens, and your pass covers it.</p>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {KINDS.map((kind) => (
            <PassCard key={kind} kind={kind} />
          ))}
        </div>
        <section className="mt-16 grid gap-8 rounded-panel border border-line bg-white p-7 md:p-12 lg:grid-cols-[1fr_1.6fr]" aria-labelledby="rules-title">
          <h2 id="rules-title" className="text-[30px] leading-9 tracking-[-0.7px]">
            How a pass works
          </h2>
          <ul className="flex flex-col gap-4 text-ink-2">
            {[
              "Your pass pays the entry fee. You still register for each run and complete it in its own window.",
              "One run earns one medal. The pass covers each region once.",
              "Miss a medal? Your pass carries over once, into the catch-up window from 1 to 14 March 2028.",
              "T-shirts are extra. All registrations and passes are final: no returns or refunds.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <Icon name="check" size={20} strokeWidth={2.2} className="mt-0.5 text-mint-dark" />
                {t}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function PassCard({ kind }: { kind: PassKind }) {
  const pass = PASSES[kind];
  return (
    <article className="flex flex-col rounded-panel border border-line bg-white p-7 md:p-9">
      <h2 className="text-h3">{pass.name}</h2>
      <p className="mt-2 text-ink-2">
        {pass.cap ? `All eight medals. Only ${pass.cap} passes, each with its own number.` : "Medals 2 to 8. You can still enter the first run on its own."}
      </p>
      <p className="mt-4 flex items-center gap-2 text-[15px] font-semibold">
        <Icon name="calendar" size={18} />
        On sale {formatDateRange(pass.from, pass.to)}
      </p>
      <ol className="mt-5 grid gap-x-6 gap-y-1.5 text-[15px] sm:grid-cols-2">
        {SEASON_ORDER.map((slug, i) =>
          pass.regions.includes(slug) ? (
            <li key={slug} className="flex gap-2">
              <span className="font-bold">{i + 1}.</span> {regionName(slug)}
            </li>
          ) : null,
        )}
      </ol>
      <div className="mt-auto pt-8">
        <Suspense fallback={<div className="h-12" />}>
          <SaleState kind={kind} />
        </Suspense>
      </div>
    </article>
  );
}

async function SaleState({ kind }: { kind: PassKind }) {
  await connection();
  const now = new Date();
  const taken = await passesTaken(await getDb(), kind, now);
  const pass = PASSES[kind];
  switch (passSale(kind, now, taken)) {
    case "on_sale":
      return (
        <div className="flex flex-wrap items-center gap-4">
          <Button href={`/checkout/pass/${pass.slug}`} prefetch={false}>
            Get the {pass.name}
          </Button>
          {pass.cap ? <span className="text-small text-ink-2">{pass.cap - taken} left</span> : null}
        </div>
      );
    case "soon":
      return <Badge tone="date">On sale from {formatDateOnly(pass.from)}</Badge>;
    case "sold_out":
      return <Badge tone="attention">All taken</Badge>;
    case "ended":
      return <Badge tone="sample">Sale ended</Badge>;
  }
}
