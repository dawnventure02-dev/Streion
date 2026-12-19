import { describe, expect, test } from "vitest";
import { ist } from "@/db/seed-data";
import type { EventDates } from "./event-status";
import { byStatusThenDate, eventAction, eventBadge, eventTiming, pickFeatured, secondsUntilNextChange, toPublicEvent, type EventRow } from "./events";
import { formatDateRange, formatDistances } from "./format";

const base: EventRow = {
  slug: "east",
  type: "region",
  title: "Where the sun chariot rolls",
  story: "",
  distancesKm: [5, 10, 21, 42],
  activities: ["run", "walk"],
  region: { number: 6, slug: "east", name: "East", color: "#D02A35", tint: "#F9E0E1", medalFrontUrl: "/medals/medal-6-front.svg" },
  opensAt: ist("2027-02-01"),
  registrationClosesAt: ist("2027-04-30", "23:59:59"),
  runWindowStart: "2027-02-01",
  runWindowEnd: "2027-04-30",
  proofDays: 30,
  isExclusive: false,
  returnsLabel: null,
};
const today = ist("2026-12-16", "12:00:00");

describe("formatting", () => {
  test("distances read naturally", () => {
    expect(formatDistances([42, 5, 21, 10])).toBe("5, 10, 21 or 42 km");
    expect(formatDistances([5, 10])).toBe("5 or 10 km");
    expect(formatDistances([21])).toBe("21 km");
  });

  test("date ranges drop repeated months and years", () => {
    expect(formatDateRange("2027-01-20", "2027-01-31")).toBe("20 to 31 Jan 2027");
    expect(formatDateRange("2027-03-15", "2027-04-02")).toBe("15 Mar to 2 Apr 2027");
    expect(formatDateRange("2026-11-15", "2027-02-10")).toBe("15 Nov 2026 to 10 Feb 2027");
  });
});

describe("event display", () => {
  test("an upcoming event shows its opening month and offers a reminder", () => {
    const e = toPublicEvent(base, 7, today);
    expect(e.status).toBe("upcoming");
    expect(eventBadge(e)).toEqual({ tone: "date", label: "Opens Feb 2027" });
    expect(eventTiming(e)).toBe("Opens 1 Feb 2027");
    expect(eventAction(e)).toMatchObject({ label: "Notify me", href: "/events/east#notify" });
  });

  test("an open event invites you in", () => {
    const e = toPublicEvent(base, 7, ist("2027-02-10"));
    expect(eventBadge(e).label).toBe("Open now");
    expect(eventTiming(e)).toBe("Open till 30 Apr 2027");
    expect(eventAction(e)).toMatchObject({ label: "Explore", variant: "primary", href: "/events/east" });
  });

  test("the public event has no price field", () => {
    expect(Object.keys(toPublicEvent(base, 0, today)).some((k) => /price|paise|amount/i.test(k))).toBe(false);
  });

  test("cards sort open, then upcoming by date, then past newest first", () => {
    const mk = (slug: string, opens: string, closes: string) =>
      toPublicEvent({ ...base, slug, opensAt: ist(opens), registrationClosesAt: ist(closes), runWindowStart: opens, runWindowEnd: closes }, 0, today);
    const list = [
      mk("past-old", "2026-05-01", "2026-06-01"),
      mk("later", "2027-05-01", "2027-06-01"),
      mk("open", "2026-12-01", "2027-01-31"),
      mk("sooner", "2027-02-01", "2027-03-01"),
      mk("past-new", "2026-09-01", "2026-10-01"),
    ];
    expect(list.sort(byStatusThenDate).map((e) => e.slug)).toEqual(["open", "sooner", "later", "past-new", "past-old"]);
  });
});

describe("pickFeatured", () => {
  const special = (slug: string, opens: string, closes: string) =>
    toPublicEvent(
      { ...base, slug, type: "festival", region: null, opensAt: ist(opens), registrationClosesAt: ist(closes), runWindowStart: opens, runWindowEnd: closes },
      0,
      today,
    );

  test("never features a region or an event that has ended", () => {
    const region = toPublicEvent({ ...base, opensAt: ist("2026-12-01") }, 0, today);
    const ended = special("ended", "2026-09-01", "2026-10-01");
    expect(pickFeatured([region, ended])).toBeUndefined();
    expect(pickFeatured([region, ended, special("holi", "2027-02-15", "2027-03-31")])?.slug).toBe("holi");
  });
});

describe("secondsUntilNextChange", () => {
  const opening = (at: string): EventDates => ({ ...base, opensAt: new Date(`${at}+05:30`) });

  test("refreshes just after the next boundary", () => {
    expect(secondsUntilNextChange([opening("2026-12-16T12:10:00")], today)).toBe(601);
  });

  test("never more often than a minute or less often than an hour", () => {
    expect(secondsUntilNextChange([opening("2026-12-16T12:00:05")], today)).toBe(60);
    expect(secondsUntilNextChange([opening("2027-02-01T00:00:00")], today)).toBe(3600);
  });
});
