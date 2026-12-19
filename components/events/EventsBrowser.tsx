"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import { Icon } from "@/components/ui/Icon";
import { byStatusThenDate, matchesSearch, type PublicEvent } from "@/lib/events";
import { plural } from "@/lib/format";
import { EventCard } from "./EventCard";

export type StatusFilter = "all" | "ongoing" | "upcoming" | "past" | "exclusive";
const STATUS_FILTERS: StatusFilter[] = ["all", "ongoing", "upcoming", "past", "exclusive"];
type Sort = "soon" | "region";

const inStatus = (e: PublicEvent, s: StatusFilter) =>
  s === "all" ||
  (s === "ongoing" && e.status === "open") ||
  (s === "upcoming" && e.status === "upcoming") ||
  (s === "past" && (e.status === "past" || e.status === "closed")) ||
  (s === "exclusive" && e.isExclusive);

/** Reads ?status= from links such as the footer's "Exclusive runs". Needs a Suspense boundary. */
export function EventsBrowserFromUrl({ events }: { events: PublicEvent[] }) {
  const param = useSearchParams().get("status");
  const initial = STATUS_FILTERS.find((s) => s === param) ?? "all";
  return <EventsBrowser key={initial} events={events} initialStatus={initial} />;
}

/** Search, sort, status and distance filters, then the events grouped Ongoing, Upcoming and Past. */
export function EventsBrowser({ events, initialStatus = "all" }: { events: PublicEvent[]; initialStatus?: StatusFilter }) {
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [distances, setDistances] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("soon");

  const allDistances = useMemo(() => [...new Set(events.flatMap((e) => e.distancesKm))].sort((a, b) => a - b), [events]);
  const count = (s: StatusFilter) => events.filter((e) => inStatus(e, s)).length;

  const shown = useMemo(() => {
    const list = events.filter(
      (e) =>
        inStatus(e, status) &&
        matchesSearch(e, query) &&
        (distances.length === 0 || distances.some((d) => e.distancesKm.includes(Number(d)))),
    );
    return list.sort(
      sort === "region" ? (a, b) => (a.region?.number ?? 9) - (b.region?.number ?? 9) || byStatusThenDate(a, b) : byStatusThenDate,
    );
  }, [events, status, query, distances, sort]);

  const groups = [
    { title: "Ongoing", items: shown.filter((e) => e.status === "open") },
    { title: "Upcoming", items: shown.filter((e) => e.status === "upcoming") },
    { title: "Past events", items: shown.filter((e) => e.status === "past" || e.status === "closed") },
  ];
  const unfiltered = status === "all" && distances.length === 0 && !query;
  const openNow = shown.filter((e) => e.status === "open").length;

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <label className="flex h-[52px] flex-1 items-center gap-2.5 rounded-input border-[1.2px] border-line bg-white px-4 focus-within:border-link md:max-w-[360px]">
          <Icon name="search" size={20} strokeWidth={1.8} className="text-ink-3" />
          <span className="sr-only">Search events</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by region, state or dish"
            className="h-full w-full bg-transparent text-[16px] placeholder:text-ink-3 focus:outline-none"
          />
        </label>
        <SelectField
          label={<span className="sr-only">Sort events</span>}
          className="gap-0 md:w-[200px]"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          options={[
            { value: "soon", label: "Opening soon" },
            { value: "region", label: "Region order" },
          ]}
        />
      </div>

      <div className="mt-8 flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
        <FilterChips
          label="Event status"
          mode="single"
          allValue="all"
          value={[status]}
          onChange={(next) => setStatus((next[0] as StatusFilter) ?? "all")}
          options={[
            { value: "all", label: `All events ${count("all")}` },
            { value: "ongoing", label: `Ongoing ${count("ongoing")}` },
            { value: "upcoming", label: `Upcoming ${count("upcoming")}` },
            { value: "past", label: `Past ${count("past")}` },
            { value: "exclusive", label: `Exclusive ${count("exclusive")}` },
          ]}
        />
        <span aria-hidden className="hidden h-6 w-px bg-line xl:block" />
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-semibold text-ink-2">Distance</span>
          <FilterChips
            label="Distance"
            mode="multi"
            value={distances}
            onChange={setDistances}
            options={allDistances.map((d) => ({ value: String(d), label: `${d} km` }))}
          />
        </div>
      </div>

      <p className="mt-8 text-[14px] text-ink-2" role="status">
        {plural(shown.length, "event")}, {openNow} open now
      </p>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-pastel-deep bg-white px-6 py-10 text-center">
          <p className="font-heading text-h4">No events match</p>
          <p className="mt-2 text-ink-2">Try another search or clear the filters.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-5"
            onClick={() => {
              setStatus("all");
              setDistances([]);
              setQuery("");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        groups.map((g) =>
          g.items.length || (unfiltered && g.title === "Ongoing") ? (
            <section key={g.title} className="mt-8" aria-label={g.title}>
              <h2 className="font-heading text-h3">{g.title}</h2>
              <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {g.title === "Ongoing" && unfiltered ? (
                  <li>
                    <QuizCard />
                  </li>
                ) : null}
                {g.items.map((e) => (
                  <li key={e.slug}>
                    <EventCard event={e} className="h-full" />
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )
      )}
    </div>
  );
}

/** "Not sure where to start?" The 1-minute quiz is not specified yet, so it points to How it works. */
function QuizCard() {
  return (
    <div className="flex h-full flex-col rounded-card bg-pastel p-5">
      <div className="grid flex-1 place-items-center py-4">
        <span className="grid size-28 place-items-center rounded-full bg-white/60 text-ink">
          <Icon name="map" size={48} strokeWidth={1.5} />
        </span>
      </div>
      <h3 className="font-heading text-h3">Not sure where to start?</h3>
      <p className="mt-2 text-[15px] leading-6 text-ink-2">Start with any open region: each medal stands on its own and fits the board later.</p>
      <Button href="/how-it-works" className="mt-5 self-start">
        See how it works
      </Button>
    </div>
  );
}
