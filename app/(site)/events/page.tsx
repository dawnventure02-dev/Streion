import type { Metadata } from "next";
import { Suspense } from "react";
import { Board } from "@/components/board/Board";
import { EventsBrowser, EventsBrowserFromUrl } from "@/components/events/EventsBrowser";
import { Button } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import { getPublicEvents } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Events",
  description: "Pick a region and run it anywhere. Every Streion event has its own metal medal and postcards.",
};

export default async function EventsPage() {
  const events = await getPublicEvents();
  return (
    <>
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#D7EAFB_0%,#F6F9FC_100%)]">
        <div aria-hidden className="absolute top-[150px] right-[-110px] hidden size-[380px] rounded-full bg-peach/40 lg:block" />
        <div className="relative mx-auto max-w-content px-5 pt-14 pb-6 xl:px-0">
          <p className="text-[15px] font-semibold text-ink-2">Events</p>
          <h1 className="mt-3 font-heading text-[40px] leading-[46px] font-bold tracking-[-1.2px] md:text-h1">
            <Highlight>Pick a region.</Highlight> Run it anywhere.
          </h1>
          <p className="mt-4 max-w-[600px] text-[18px] leading-7 text-ink-2">
            Every event has its own metal medal and postcards. Finish within 30 days of your start date, in one go or over
            several days.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-content px-5 pt-6 pb-16 xl:px-0">
        {/* The fallback (no URL filter) is what gets prerendered; ?status= is applied in the browser. */}
        <Suspense fallback={<EventsBrowser events={events} />}>
          <EventsBrowserFromUrl events={events} />
        </Suspense>

        <section className="relative mt-20 grid items-center gap-10 overflow-hidden rounded-panel bg-ink px-8 py-12 text-white md:grid-cols-[1fr_300px] md:px-12" aria-labelledby="board-banner">
          <div aria-hidden className="absolute top-1/2 right-[-80px] hidden size-[460px] -translate-y-1/2 rounded-full bg-[#1E2E52] md:block" />
          <div className="relative">
            <h2 id="board-banner" className="text-[32px] leading-10 tracking-[-0.8px] text-white md:text-[40px] md:leading-[46px]">
              Eight medals, one board
            </h2>
            <ul className="mt-6 flex flex-col gap-2.5 text-night-ink">
              {["Each medal is shaped like its part of India", "Finish all eight and they lock into one map", "Collect them in any order, as each region opens"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <Icon name="check" size={18} strokeWidth={2.2} className="text-pastel" />
                  {t}
                </li>
              ))}
            </ul>
            <Button href="/collection" variant="secondary" className="mt-8">
              See the collection
            </Button>
          </div>
          <div className="relative mx-auto w-[240px] md:w-full">
            <Board complete className="drop-shadow-2xl" />
          </div>
        </section>

        <section className="mt-10 flex flex-col gap-5 rounded-panel border border-line bg-white px-6 py-7 sm:flex-row sm:items-center md:px-8" aria-labelledby="teams-title">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-peach-light text-ink">
            <Icon name="users" size={26} />
          </span>
          <div className="flex-1">
            <h2 id="teams-title" className="font-heading text-[22px] leading-7">
              Running as an office, school or club?
            </h2>
            <p className="mt-1 text-ink-2">We set up private runs with your own certificates.</p>
          </div>
          <Button href="/teams" variant="outline">
            Talk to us
          </Button>
        </section>
      </div>
    </>
  );
}
