import type { Metadata } from "next";
import { Suspense } from "react";
import { Empty, PageLoading, PageTitle } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadPostcards, loadRuns } from "@/lib/dashboard/data";
import { isActive, isFinished } from "@/lib/dashboard/rules";

export const metadata: Metadata = { title: "Postcards", robots: { index: false } };

export default function PostcardsPage() {
  return (
    <>
      <PageTitle title="Postcards">Short stories about the places on your route. They open when you register.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Postcards />
      </Suspense>
    </>
  );
}

async function Postcards() {
  const user = await requireUser("/dashboard/postcards");
  const db = await getDb();
  // The same rule as the database policy: closed runs lose their postcards.
  const runs = (await loadRuns(db, user.id)).filter((r) => isActive(r) || isFinished(r));
  const events = [...new Map(runs.map((r) => [r.event.id, r])).values()];
  const postcards = await loadPostcards(db, events.map((r) => r.event.id));
  if (events.length === 0) {
    return (
      <Empty title="No postcards yet" action={<Button href="/events">Find a run</Button>}>
        Register for a run and its postcards open here.
      </Empty>
    );
  }
  return (
    <div className="flex flex-col gap-12">
      {events.map(({ event, region }) => {
        const cards = postcards.filter((p) => p.eventId === event.id);
        return (
          <section key={event.id} aria-labelledby={`cards-${event.slug}`}>
            <h2 id={`cards-${event.slug}`} className="text-h3">
              {event.title}
            </h2>
            {cards.length === 0 ? <p className="mt-2 text-ink-2">The postcards for this run are still being written.</p> : null}
            <ol className="mt-5 grid gap-5 md:grid-cols-2">
              {cards.map((card) => (
                <li key={card.id} className="overflow-hidden rounded-card border border-line bg-white">
                  <div className="h-2" style={{ backgroundColor: region?.color ?? "#7FB4E3" }} />
                  <div className="p-6">
                    <p className="text-[13px] font-semibold text-ink-2">
                      {card.position}. {card.state}
                    </p>
                    <h3 className="mt-1 text-h4">{card.place}</h3>
                    <p className="mt-2 text-ink-2">{card.story}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
