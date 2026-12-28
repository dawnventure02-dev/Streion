import { describe, expect, test } from "vitest";
import { ist } from "@/db/seed-data";
import { activityDateProblem, canSubmitProof, coversDistance, parseDistance, parseProofLink } from "./rules";

const domains = ["strava.com", "strava.app.link", "connect.garmin.com", "nike.com"];

describe("proof links", () => {
  test("the same activity always gives the same link", () => {
    const same = ["https://www.strava.com/activities/123", "http://strava.com/activities/123/", "m.strava.com/activities/123?utm_source=x#top", " https://strava.com/activities/123?share_sig=1 "];
    for (const link of same) expect(parseProofLink(link, domains)).toEqual({ ok: true, url: "https://www.strava.com/activities/123" });
  });
  test("keeps parameters other apps may need", () => {
    expect(parseProofLink("https://www.nike.com/run/share?id=9&utm_medium=x", domains)).toEqual({ ok: true, url: "https://www.nike.com/run/share?id=9" });
    expect(parseProofLink("https://strava.app.link/AbC", domains)).toEqual({ ok: true, url: "https://strava.app.link/AbC" });
  });
  test("rejects other sites, lookalikes and home pages", () => {
    for (const bad of ["https://example.com/a", "https://strava.com.evil.example/activities/1", "https://notstrava.com/activities/1", "https://strava.com@evil.example/1", "https://a:b@strava.com/activities/1", "https://strava.com:8080/activities/1", "https://www.strava.com/", "javascript:alert(1)", "", "my run"]) {
      expect(parseProofLink(bad, domains).ok, bad).toBe(false);
    }
  });
});

test("distances", () => {
  expect(parseDistance("21.1")).toBe(21.1);
  expect(parseDistance("5,5")).toBe(5.5);
  for (const bad of ["", "0", "-5", "1e3", "5.123", "900", "ten"]) expect(parseDistance(bad)).toBeNull();
  expect(coversDistance([10.1, 10.9], 21)).toBe(true);
  expect(coversDistance([0.1, 0.2, 4.7], 5)).toBe(true);
  expect(coversDistance([20.99], 21)).toBe(false);
});

test("activity dates stay inside the run window and in the past", () => {
  const run = { runWindowStart: "2027-04-29", runWindowEnd: "2027-05-08" };
  expect(activityDateProblem("2027-04-29", run, "2027-05-01")).toBeNull();
  for (const bad of ["2027-04-28", "2027-05-09", "", "x"]) expect(activityDateProblem(bad, run, "2027-05-12")).not.toBeNull();
  expect(activityDateProblem("2027-05-03", run, "2027-05-01")).toMatch(/future/);
});

test("proof is accepted until the deadline", () => {
  const proofDeadline = ist("2027-05-15", "23:59:59");
  expect(canSubmitProof({ status: "registered", proofDeadline }, ist("2027-05-15", "23:59:59"))).toBe(true);
  expect(canSubmitProof({ status: "registered", proofDeadline }, ist("2027-05-16"))).toBe(false);
  expect(canSubmitProof({ status: "verified", proofDeadline }, ist("2027-05-01"))).toBe(false);
});
