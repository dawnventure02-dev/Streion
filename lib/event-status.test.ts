import { describe, expect, test } from "vitest";
import {
  daysLeft,
  endOfIstDay,
  eventStatus,
  istDate,
  lastProofDeadline,
  proofDeadline,
  registrationStartDate,
  returnLabel,
  type EventDates,
} from "./event-status";

const ist = (s: string) => new Date(`${s}+05:30`);

// Republic Day Run 2027 (seed data): opens 1 Dec, run 20 to 31 Jan, registration closes 31 Jan.
const republicDay: EventDates = {
  opensAt: ist("2026-12-01T00:00:00"),
  registrationClosesAt: ist("2027-01-31T23:59:59"),
  runWindowStart: "2027-01-20",
  runWindowEnd: "2027-01-31",
  proofDays: 30,
  isExclusive: false,
  returnsLabel: "Returns January 2028",
};

describe("IST dates", () => {
  test("an instant late on 31 Jan UTC is already 1 Feb in India", () => {
    expect(istDate(new Date("2027-01-31T19:00:00Z"))).toBe("2027-02-01");
  });

  test("end of an IST day is 23:59:59.999 IST", () => {
    expect(endOfIstDay("2027-02-07").toISOString()).toBe("2027-02-07T18:29:59.999Z");
  });
});

describe("eventStatus", () => {
  test("follows opens_at, registration close and the last proof deadline", () => {
    expect(eventStatus(republicDay, ist("2026-11-30T23:59:59"))).toBe("upcoming");
    expect(eventStatus(republicDay, ist("2026-12-01T00:00:00"))).toBe("open");
    expect(eventStatus(republicDay, ist("2027-01-31T23:59:59"))).toBe("open");
    expect(eventStatus(republicDay, ist("2027-02-01T00:00:00"))).toBe("closed");
    expect(eventStatus(republicDay, ist("2027-02-07T23:59:59"))).toBe("closed");
    expect(eventStatus(republicDay, ist("2027-02-08T00:00:00"))).toBe("past");
  });

  test("the last proof deadline is 7 days after the run window", () => {
    expect(istDate(lastProofDeadline(republicDay))).toBe("2027-02-07");
  });

  test("past events say when they return, or that they won't", () => {
    const later = ist("2027-03-01T00:00:00");
    expect(returnLabel(republicDay, later)).toBe("Returns January 2028");
    expect(returnLabel({ ...republicDay, isExclusive: true }, later)).toBe("Will not return");
    expect(returnLabel(republicDay, ist("2027-01-10T00:00:00"))).toBeNull();
  });
});

describe("start date and proof deadline", () => {
  test("paying before the run window starts the clock on the window's first day", () => {
    expect(registrationStartDate(ist("2026-12-16T10:00:00"), republicDay)).toBe("2027-01-20");
  });

  test("paying during the window starts the clock that day", () => {
    expect(registrationStartDate(ist("2027-01-25T21:00:00"), republicDay)).toBe("2027-01-25");
  });

  test("30 days from the start, capped at 7 days after the window", () => {
    const region: EventDates = { ...republicDay, runWindowStart: "2026-11-15", runWindowEnd: "2027-02-10" };
    expect(istDate(proofDeadline("2026-11-20", region))).toBe("2026-12-20");
    expect(istDate(proofDeadline("2027-02-10", region))).toBe("2027-02-17");
  });

  test("someone who runs on the last day still gets a week", () => {
    expect(istDate(proofDeadline("2027-01-31", republicDay))).toBe("2027-02-07");
  });

  test("days left rounds up and never goes below zero", () => {
    const deadline = endOfIstDay("2027-02-07");
    expect(daysLeft(deadline, ist("2027-02-07T09:00:00"))).toBe(1);
    expect(daysLeft(deadline, ist("2027-02-06T00:00:00"))).toBe(2);
    expect(daysLeft(deadline, ist("2027-02-09T00:00:00"))).toBe(0);
  });
});
