/**
 * Events as the public pages see them: no prices, status computed from dates (lib/event-status.ts).
 * Pure functions, so they can be tested without a database or Next.js.
 */
import type { BadgeTone } from "@/components/ui/Badge";
import type { EmblemName } from "@/components/ui/icon-paths";
import { eventStatus, lastProofDeadline, returnLabel, type EventDates, type EventStatus } from "./event-status";
import { formatDay, formatMonthYear } from "./format";

export type PublicRegion = {
  number: number;
  slug: string;
  name: string;
  color: string;
  tint: string;
  medalFrontUrl: string;
};

/** Everything a card, row or page needs about an event. Deliberately has no price field. */
export type PublicEvent = {
  slug: string;
  type: "region" | "festival" | "exclusive";
  title: string;
  story: string;
  distancesKm: number[];
  activities: string[];
  region: PublicRegion | null;
  postcardCount: number;
  opensAt: Date;
  registrationClosesAt: Date;
  runWindowStart: string;
  runWindowEnd: string;
  isExclusive: boolean;
  /** The catch-up edition of a region. */
  isCatchUp: boolean;
  /** Picked in admin for Home. */
  isFeatured: boolean;
  status: EventStatus;
  /** For past events: "Returns October 2027", "Will not return", or null. */
  returnLabel: string | null;
  /** Lower-case words for search: title, story, region name, states and dishes. */
  searchText: string;
};

export type EventRow = EventDates & {
  slug: string;
  type: PublicEvent["type"];
  title: string;
  story: string;
  distancesKm: number[];
  activities: string[];
  region: PublicRegion | null;
  isCatchUp?: boolean;
  isFeatured?: boolean;
  /** Extra search words, e.g. the region's states and dishes. */
  keywords?: readonly string[];
};

export function toPublicEvent(row: EventRow, postcardCount: number, now: Date): PublicEvent {
  return {
    slug: row.slug,
    type: row.type,
    title: row.title,
    story: row.story,
    distancesKm: row.distancesKm,
    activities: row.activities,
    region: row.region,
    postcardCount,
    opensAt: row.opensAt,
    registrationClosesAt: row.registrationClosesAt,
    runWindowStart: row.runWindowStart,
    runWindowEnd: row.runWindowEnd,
    isExclusive: row.isExclusive,
    isCatchUp: row.isCatchUp ?? false,
    isFeatured: row.isFeatured ?? false,
    status: eventStatus(row, now),
    returnLabel: returnLabel(row, now),
    searchText: [row.title, row.story, row.region?.name ?? "", ...(row.keywords ?? [])].join(" ").toLowerCase(),
  };
}

/** Does the event match every word typed into search? */
export function matchesSearch(e: PublicEvent, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((w) => e.searchText.includes(w));
}

/**
 * Seconds until any event's status next changes, so cached pages refresh right then.
 * Kept between one minute and one hour.
 */
export function secondsUntilNextChange(rows: readonly EventDates[], now: Date): number {
  const nowMs = now.getTime();
  const next = rows
    .flatMap((e) => [e.opensAt, e.registrationClosesAt, lastProofDeadline(e)])
    .map((d) => d.getTime() - nowMs)
    .filter((ms) => ms > 0);
  const seconds = next.length ? Math.ceil(Math.min(...next) / 1000) + 1 : 3600;
  return Math.min(3600, Math.max(60, seconds));
}

/** The status badge on cards and rows. */
export function eventBadge(e: PublicEvent): { tone: BadgeTone; label: string } {
  switch (e.status) {
    case "open":
      return { tone: "open", label: "Open now" };
    case "upcoming":
      return { tone: "date", label: `Opens ${formatMonthYear(e.opensAt)}` };
    case "closed":
      return { tone: "soon", label: "Registrations closed" };
    case "past":
      return { tone: "sample", label: e.returnLabel ?? "Ended" };
  }
}

/** One line about timing, shown where the design had a price. */
export function eventTiming(e: PublicEvent): string {
  switch (e.status) {
    case "open":
      return `Open till ${formatDay(e.registrationClosesAt)}`;
    case "upcoming":
      return `Opens ${formatDay(e.opensAt)}`;
    case "closed":
      return "Proof still open for runners";
    case "past":
      return e.returnLabel ?? "Ended";
  }
}

/** Open events invite you in; upcoming ones offer a reminder; others just link to the page. */
export function eventAction(e: PublicEvent): { label: string; variant: "primary" | "outline"; href: string } {
  const href = `/events/${e.slug}`;
  if (e.status === "open") return { label: "Explore", variant: "primary", href };
  if (e.status === "upcoming") return { label: "Notify me", variant: "outline", href: `${href}#notify` };
  return { label: "View", variant: "outline", href };
}

/** Festival and exclusive events have no region medal yet: a ribbon medal with an emblem stands in. */
export const SPECIAL_MEDALS: Record<string, { emblem: EmblemName; color: string; tint: string; label?: string }> = {
  "republic-day-run-2027": { emblem: "spark", color: "#2F6DB5", tint: "#E1ECF8", label: "26" },
  "holi-colour-run-2027": { emblem: "splash", color: "#C21D5C", tint: "#F8E2EE" },
  "monsoon-miles-2027": { emblem: "drop", color: "#1C9488", tint: "#DDF0F3" },
};
const DEFAULT_SPECIAL = { emblem: "spark" as EmblemName, color: "#C99A3D", tint: "#FDF0D6" };

export function specialMedal(slug: string) {
  return SPECIAL_MEDALS[slug] ?? DEFAULT_SPECIAL;
}

/**
 * The event featured on Home with a countdown: the one picked in admin, if it is open or upcoming.
 * Otherwise: Regions have their own section there, so only
 * festival and exclusive events that are open or still to come qualify.
 */
export function pickFeatured(events: readonly PublicEvent[]): PublicEvent | undefined {
  const current = events.filter((e) => e.status === "open" || e.status === "upcoming");
  const chosen = current.find((e) => e.isFeatured);
  if (chosen) return chosen;
  const candidates = current
    .filter((e) => e.type !== "region")
    .sort(byStatusThenDate);
  // Open decision: for now the first in card order, i.e. an open event before an upcoming one.
  return candidates[0];
}

/** Card order: open first, then upcoming by opening date, then closed, then past (newest first). */
export function byStatusThenDate(a: PublicEvent, b: PublicEvent): number {
  const rank = { open: 0, upcoming: 1, closed: 2, past: 3 } as const;
  if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
  if (a.status === "past") return b.registrationClosesAt.getTime() - a.registrationClosesAt.getTime();
  if (a.status === "open") return (a.region?.number ?? 9) - (b.region?.number ?? 9) || a.opensAt.getTime() - b.opensAt.getTime();
  return a.opensAt.getTime() - b.opensAt.getTime();
}
