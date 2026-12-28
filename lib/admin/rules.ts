/** What the admin forms accept. Pure, with tests. */
import { endOfIstDay } from "@/lib/event-status";

export type Get = (name: string) => string;
type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };
const bad = (error: string) => ({ ok: false as const, error });

export type EventInput = {
  slug: string;
  type: "region" | "festival" | "exclusive";
  regionId: string | null;
  title: string;
  story: string;
  distancesKm: number[];
  activities: ("run" | "walk" | "cycle")[];
  opensAt: Date;
  registrationClosesAt: Date;
  runWindowStart: string;
  runWindowEnd: string;
  proofDays: number;
  returnsLabel: string | null;
  isExclusive: boolean;
  isCatchUp: boolean;
  isPublished: boolean;
};

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const startOfIstDay = (day: string) => new Date(`${day}T00:00:00+05:30`);

export function parseEvent(get: Get): Parsed<EventInput> {
  const slug = get("slug").trim().toLowerCase();
  const type = (["region", "festival", "exclusive"] as const).find((t) => t === get("type"));
  const title = get("title").trim();
  const story = get("story").trim();
  const distancesKm = [...new Set(get("distances").split(/[,\s]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const activities = (["run", "walk", "cycle"] as const).filter((a) => get(`activity-${a}`) === "on");
  const [opens, closes, from, to] = ["opens", "closes", "runFrom", "runTo"].map((n) => get(n).trim());
  const proofDays = Number(get("proofDays"));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return bad("Use small letters, numbers and dashes in the web address, like monsoon-miles-2027.");
  if (!type) return bad("Choose the type of event.");
  if (type === "region" && !get("regionId")) return bad("Choose the region this event belongs to.");
  if (title.length < 3 || title.length > 120) return bad("Enter a title of 3 to 120 characters.");
  if (story.length < 20) return bad("Write a story of at least 20 characters.");
  if (!distancesKm.length || distancesKm.some((d) => !Number.isInteger(d) || d < 1 || d > 200)) return bad("Enter whole distances in km, separated by commas, like 5, 10, 21.");
  if (!activities.length) return bad("Choose at least one activity.");
  if (![opens, closes, from, to].every(isDay)) return bad("Fill in all four dates.");
  if (opens > closes) return bad("Registration can’t close before it opens.");
  if (from > to) return bad("The run window can’t end before it starts.");
  if (closes > to) return bad("Registration can’t close after the run window ends.");
  if (!Number.isInteger(proofDays) || proofDays < 1 || proofDays > 120) return bad("Days to send proof must be between 1 and 120.");
  return {
    ok: true,
    value: {
      slug, type, title, story, distancesKm, activities, proofDays,
      regionId: type === "region" ? get("regionId") : null,
      opensAt: startOfIstDay(opens),
      registrationClosesAt: endOfIstDay(closes),
      runWindowStart: from,
      runWindowEnd: to,
      returnsLabel: get("returnsLabel").trim() || null,
      isExclusive: type === "exclusive" || get("isExclusive") === "on",
      isCatchUp: type === "region" && get("isCatchUp") === "on",
      isPublished: get("isPublished") === "on",
    },
  };
}

export type ExtraInput =
  | { kind: "postcard"; position: number; place: string; state: string; story: string }
  | { kind: "question"; position: number; question: string; answer: string };

export function parseExtra(get: Get): Parsed<ExtraInput> {
  const position = Number(get("position"));
  if (!Number.isInteger(position) || position < 1 || position > 99) return bad("Give it a number from 1 to 99.");
  const text = (name: string) => get(name).trim();
  if (get("kind") === "postcard") {
    if (!text("place") || !text("state") || !text("story")) return bad("Fill in the place, state and story.");
    return { ok: true, value: { kind: "postcard", position, place: text("place"), state: text("state"), story: text("story") } };
  }
  if (!text("question") || !text("answer")) return bad("Fill in the question and the answer.");
  return { ok: true, value: { kind: "question", position, question: text("question"), answer: text("answer") } };
}

/** "599" or "599.50" rupees -> paise. */
export function parseRupees(input: string): number | null {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.replace(/[₹,\s]/g, ""));
  if (!match) return null;
  const paise = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return paise >= 100 ? paise : null; // Razorpay's minimum is ₹1
}

export type AnnouncementInput = { text: string; linkLabel: string | null; linkHref: string | null; startsAt: Date; endsAt: Date };

export function parseAnnouncement(get: Get): Parsed<AnnouncementInput> {
  const text = get("text").trim();
  const linkLabel = get("linkLabel").trim();
  const linkHref = get("linkHref").trim();
  const [from, to] = [get("from"), get("to")];
  if (text.length < 5 || text.length > 140) return bad("Write 5 to 140 characters.");
  if (/₹|\brs\.?\s*\d/i.test(text)) return bad("Leave prices out: they show only on event pages and at checkout.");
  if (Boolean(linkLabel) !== Boolean(linkHref)) return bad("A link needs both its words and its address.");
  if (linkHref && !/^\/(?!\/)/.test(linkHref)) return bad("Link to a page on this site, starting with /, like /events.");
  if (!isDay(from) || !isDay(to) || from > to) return bad("Choose a first and last day.");
  return { ok: true, value: { text, linkLabel: linkLabel || null, linkHref: linkHref || null, startsAt: startOfIstDay(from), endsAt: endOfIstDay(to) } };
}

export function parseTracking(get: Get): Parsed<{ courier: string; awbNumber: string; trackingUrl: string | null }> {
  const courier = get("courier").trim();
  const awbNumber = get("awbNumber").trim();
  const trackingUrl = get("trackingUrl").trim();
  if (!courier || !awbNumber) return bad("Enter the courier and tracking number.");
  if (trackingUrl && !/^https:\/\/[^\s]+$/.test(trackingUrl)) return bad("The tracking link must start with https://");
  return { ok: true, value: { courier, awbNumber, trackingUrl: trackingUrl || null } };
}

export function parseDomains(input: string): Parsed<string[]> {
  const domains = [...new Set(input.toLowerCase().split(/[\s,]+/).filter(Boolean))];
  const wrong = domains.find((d) => !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d));
  if (wrong) return bad(`“${wrong}” isn’t a website name. Write it like strava.com.`);
  return domains.length ? { ok: true, value: domains } : bad("Keep at least one app.");
}

/** One CSV cell. A leading =, +, - or @ would run as a formula in Excel, so it gets an apostrophe. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
