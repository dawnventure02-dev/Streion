import type { Metadata } from "next";
import Image from "next/image";
import { Board } from "@/components/board/Board";
import { ProgressCard } from "@/components/board/ProgressCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { eventAction, eventBadge } from "@/lib/events";
import { getPublicEvents, getRegions } from "@/lib/queries";

export const metadata: Metadata = {
  title: "The Collection",
  description: "Sunrise to Starlight: eight medals shaped like the regions of India that lock together into one board.",
};

const PIECES: { icon: IconName; title: string; text: string }[] = [
  { icon: "medal", title: "One medal per region", text: "Each piece is a full medal on its own, with a ribbon to wear on finish day." },
  { icon: "board", title: "Clicks into place", text: "Magnets on the back hold each piece in its own slot on the board." },
  { icon: "gift", title: "Finish all eight", text: "When all eight pieces are yours, the board that holds them is next." },
];

export default async function CollectionPage() {
  const [regions, events] = await Promise.all([getRegions(), getPublicEvents()]);
  const regionEvent = new Map(events.filter((e) => e.region && !e.isCatchUp).map((e) => [e.region!.slug, e]));

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="mx-auto grid max-w-content items-center gap-12 px-5 py-16 lg:grid-cols-[1fr_520px] lg:py-20 xl:px-0">
          <div>
            <p className="text-[15px] font-semibold text-night-ink">Sunrise to Starlight</p>
            <h1 className="mt-4 font-heading text-[48px] leading-[54px] font-bold tracking-[-1.6px] text-white md:text-[60px] md:leading-[66px] md:tracking-[-2px] xl:text-[72px] xl:leading-[80px] xl:tracking-[-2.4px]">
              Eight pieces.{" "}
              <br />
              One board.{" "}
              <br />
              <Highlight tone="dark">All of India.</Highlight>
            </h1>
            <p className="mt-6 max-w-[520px] text-[18px] leading-7 text-night-ink">
              Every region you finish sends home a medal shaped like its part of India. Finish all eight and they lock
              together into one map on the board.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/events" variant="secondary">
                Start with one region
              </Button>
              <Button href="/how-it-works" variant="outlineOnDark">
                How it works
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[460px]">
            <div aria-hidden className="absolute inset-[-12%] rounded-full bg-[#1E2E52]" />
            <Board complete className="relative drop-shadow-2xl" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-content px-5 py-20 xl:px-0" aria-labelledby="fit-title">
        <h2 id="fit-title" className="text-center text-[34px] leading-10 tracking-[-1px] md:text-h2">
          How the pieces fit
        </h2>
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {PIECES.map((p) => (
            <li key={p.title} className="rounded-card border border-line bg-white p-7">
              <span className="grid size-14 place-items-center rounded-full bg-pastel text-ink">
                <Icon name={p.icon} size={26} />
              </span>
              <h3 className="mt-6 font-heading text-h4">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-6 text-ink-2">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-mist/70 py-20" aria-labelledby="regions-title">
        <div className="mx-auto max-w-content px-5 xl:px-0">
          <h2 id="regions-title" className="text-[34px] leading-10 tracking-[-1px] md:text-h2">
            All eight <Highlight>regions</Highlight>
          </h2>
          <p className="mt-3 text-ink-2">What each piece carries, and when it opens.</p>

          <div aria-hidden className="mt-10 hidden grid-cols-[120px_1.4fr_1fr_1fr_150px] gap-6 px-4 text-[13px] font-semibold text-ink-2 lg:grid">
            <span>Medal</span>
            <span>Region and states</span>
            <span>On the front</span>
            <span>On the back</span>
            <span>Opens</span>
          </div>
          <ul className="mt-4 flex flex-col gap-3">
            {regions.map((r) => {
              const event = regionEvent.get(r.slug);
              const badge = event ? eventBadge(event) : null;
              const action = event ? eventAction(event) : null;
              return (
                <li
                  key={r.slug}
                  className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-5 gap-y-3 rounded-2xl border border-line bg-white p-3 lg:grid-cols-[120px_1.4fr_1fr_1fr_150px] lg:items-center lg:gap-6 lg:p-2 lg:pr-4"
                >
                  <div className="relative row-span-2 h-24 rounded-xl lg:row-span-1 lg:h-20" style={{ backgroundColor: r.tint }}>
                    <Image src={r.medalFrontUrl} alt={`${r.name} medal`} fill sizes="120px" className="object-contain p-2" />
                  </div>
                  <div>
                    <h3 className="font-heading text-[20px] leading-7">
                      {r.number}. {r.name}
                    </h3>
                    <p className="text-[13px] leading-[18px] text-ink-2">{r.states.join(", ")}</p>
                  </div>
                  <p className="col-start-2 text-[14px] leading-5 font-semibold lg:col-start-auto">
                    <span className="sr-only">On the front: </span>
                    {r.frontText}
                  </p>
                  <p className="col-start-2 text-[14px] leading-5 lg:col-start-auto">
                    <span className="sr-only">On the back: </span>
                    <span className="font-semibold">{r.dishes.join(" and ")}</span>
                    <span className="block text-[13px] text-ink-2">{r.backPattern}</span>
                  </p>
                  {event && badge && action ? (
                    <div className="col-start-2 flex flex-wrap items-center gap-3 lg:col-start-auto lg:flex-col lg:items-start">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <Button href={action.href} size="sm" variant={action.variant} className="px-4">
                        {action.label}
                        <span className="sr-only"> {r.name}</span>
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-content gap-6 px-5 py-20 md:grid-cols-2 xl:px-0">
        <div className="rounded-panel border border-line bg-white p-8">
          <span className="grid size-14 place-items-center rounded-full bg-peach-light text-ink">
            <Icon name="refund" size={26} />
          </span>
          <h2 className="mt-6 font-heading text-[26px] leading-8">Missed a region?</h2>
          <p className="mt-2 text-ink-2">
            Every region you missed reopens once, in the catch-up window from 1 to 14 March 2028, so you can still
            complete your board.
          </p>
          <Button href="/events?status=past" variant="outline" className="mt-6">
            See past events
          </Button>
        </div>
        <div className="flex flex-col gap-6 rounded-panel bg-pastel p-8 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="font-heading text-[26px] leading-8">Already running?</h2>
            <p className="mt-2 max-w-[260px] text-ink-2">See which pieces you have and what to run next.</p>
            <Button href="/dashboard" className="mt-6">
              Open my dashboard
            </Button>
          </div>
          <ProgressCard collected={[1, 4]} label="Sample board" className="w-full lg:w-[240px]" />
        </div>
      </section>
    </>
  );
}
