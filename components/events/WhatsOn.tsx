import Link from "next/link";
import { MedalArt } from "@/components/medal/MedalArt";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { byStatusThenDate, eventAction, eventBadge, eventTiming, pickFeatured, specialMedal, type PublicEvent } from "@/lib/events";
import { formatDateRange, formatDistances } from "@/lib/format";
import { Countdown } from "./Countdown";

/**
 * What's on (Home): a featured special with a countdown, then four columns:
 * Ongoing, Upcoming, Past (returning) and Exclusive.
 */
export function WhatsOn({ events }: { events: readonly PublicEvent[] }) {
  const sorted = [...events].sort(byStatusThenDate);
  const featured = pickFeatured(events);
  const columns: { title: string; empty: string; items: PublicEvent[] }[] = [
    { title: "Ongoing", empty: "Nothing open right now.", items: sorted.filter((e) => e.status === "open") },
    { title: "Upcoming", empty: "New dates soon.", items: sorted.filter((e) => e.status === "upcoming") },
    {
      title: "Past, returning",
      empty: "No returning runs yet.",
      items: sorted.filter((e) => (e.status === "past" || e.status === "closed") && !e.isExclusive),
    },
    { title: "Exclusive", empty: "No exclusive runs yet.", items: sorted.filter((e) => e.isExclusive) },
  ];

  return (
    <div className="flex flex-col gap-8">
      {featured ? <FeaturedEvent event={featured} /> : null}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => (
          <section key={col.title} aria-label={col.title} className="min-w-0">
            <h3 className="flex items-center justify-between font-heading text-h4">
              {col.title}
              <span className="text-[13px] font-semibold text-ink-2">{col.items.length}</span>
            </h3>
            {col.items.length ? (
              <ul className="mt-3 flex flex-col gap-2.5">
                {col.items.slice(0, 4).map((e) => (
                  <li key={e.slug}>
                    <MiniEventRow event={e} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-input border border-dashed border-line px-4 py-5 text-small text-ink-2">{col.empty}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function FeaturedEvent({ event }: { event: PublicEvent }) {
  const action = eventAction(event);
  const badge = eventBadge(event);
  const tint = event.region?.tint ?? specialMedal(event.slug).tint;
  const open = event.status === "open";
  return (
    <article className="grid overflow-hidden rounded-panel bg-ink text-white md:grid-cols-[280px_1fr]">
      <div className="grid place-items-center p-8" style={{ backgroundColor: tint }}>
        <MedalArt event={event} sizes="200px" className="h-[200px] w-[170px]" />
      </div>
      <div className="flex flex-col gap-5 p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10">
        <div>
          <Badge tone={badge.tone === "date" ? "dateOnColor" : badge.tone}>{badge.label}</Badge>
          <h3 className="mt-3 font-heading text-h3 text-white">{event.title}</h3>
          <ul className="mt-3 flex flex-col gap-1.5 text-[15px] text-night-ink">
            <li className="flex items-center gap-2">
              <Icon name="calendar" size={18} />
              Run any day, {formatDateRange(event.runWindowStart, event.runWindowEnd)}
            </li>
            <li className="flex items-center gap-2">
              <Icon name="route" size={18} />
              {formatDistances(event.distancesKm)}
            </li>
          </ul>
          <p className="mt-3 max-w-[460px] text-[15px] leading-6 text-night-ink">{event.story}</p>
        </div>
        <div className="flex flex-col gap-5">
          <Countdown
            target={open ? event.registrationClosesAt : event.opensAt}
            label={open ? "Registrations close in" : "Opens in"}
            tone="dark"
          />
          <Button href={action.href} variant={open ? "inverse" : "secondary"} className="self-start">
            {open ? "Explore this run" : action.label}
          </Button>
        </div>
      </div>
    </article>
  );
}

/** A compact event row: medal thumbnail, title, timing and status. */
export function MiniEventRow({ event }: { event: PublicEvent }) {
  const tint = event.region?.tint ?? specialMedal(event.slug).tint;
  const badge = eventBadge(event);
  return (
    <Link
      href={eventAction(event).href}
      className="flex items-center gap-3 rounded-input border border-line bg-white p-2.5 pr-3 transition-colors hover:border-pastel-deep"
    >
      <span className="grid size-14 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: tint }}>
        <MedalArt event={event} sizes="48px" className="size-12" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-5 font-bold">{event.title}</span>
        <span className="block truncate text-[13px] leading-5 text-ink-2">
          {event.region ? `${event.region.name} · ` : ""}
          {event.status === "past" ? badge.label : eventTiming(event)}
        </span>
      </span>
    </Link>
  );
}
