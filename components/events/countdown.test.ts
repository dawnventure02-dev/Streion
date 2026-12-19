import { describe, expect, test } from "vitest";
import { countdownParts } from "./Countdown";

describe("countdownParts", () => {
  const target = new Date("2027-01-31T18:29:59Z"); // 31 Jan 23:59:59 IST

  test("splits the time left into days, hours, minutes and seconds", () => {
    const now = target.getTime() - ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
    expect(countdownParts(target, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false });
  });

  test("stops at zero once the moment has passed", () => {
    expect(countdownParts(target, target.getTime() + 60_000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true });
  });
});
