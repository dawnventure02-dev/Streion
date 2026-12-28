import { expect, test } from "vitest";
import { ist } from "@/db/seed-data";
import { currentStep, daysLeftText, pickActive, runAction, runBadge, windowPercent, type RunState } from "./rules";

const run = (over: Partial<RunState> = {}): RunState => ({
  status: "registered", distanceKm: 10, proofDeadline: ist("2027-05-15", "23:59:59"), verifiedAt: null,
  runWindowStart: "2027-04-29", runWindowEnd: "2027-05-08", proofs: [], ...over,
});
const during = ist("2027-05-01", "10:00:00");
const link = (status: RunState["proofs"][number]["status"], km = 10) => ({ status, km });

test("each stage has one badge, action and step", () => {
  const cases: [RunState, Date, string, string | null, number][] = [
    [run(), ist("2027-04-20"), "Starts 29 Apr 2027", null, 1],
    [run(), during, "Awaiting proof", "submit", 1],
    [run(), ist("2027-05-10"), "Awaiting proof", "submit", 2],
    [run({ status: "proof_submitted", proofs: [link("in_review")] }), during, "In review", "submit", 3],
    [run({ status: "proof_submitted", proofs: [link("in_review", 4)] }), during, "Awaiting proof", "submit", 2],
    [run({ status: "proof_submitted", proofs: [link("needs_clearer_photo")] }), during, "Needs a clearer photo", "submit", 2],
    [run({ status: "proof_submitted", proofs: [link("in_review")] }), ist("2027-05-20"), "In review", null, 3],
    [run(), ist("2027-05-16"), "Closed", null, 2],
    [run({ status: "verified" }), during, "Approved", "track", 4],
    [run({ status: "shipped" }), during, "Shipped", "track", 5],
    [run({ status: "delivered" }), during, "Delivered", "certificate", 6],
  ];
  for (const [r, now, label, action, step] of cases) {
    expect([runBadge(r, now).label, runAction(r, now), currentStep(r, now)]).toEqual([label, action, step]);
  }
});

test("the active run is the one the runner must act on first", () => {
  const waiting = run({ status: "proof_submitted", proofs: [link("in_review")], proofDeadline: ist("2027-05-05") });
  const later = run({ proofDeadline: ist("2027-05-20") });
  const sooner = run({ proofDeadline: ist("2027-05-12") });
  expect(pickActive([waiting, later, sooner, run({ status: "delivered" })], during)).toBe(sooner);
  expect(pickActive([waiting], during)).toBe(waiting);
  expect(pickActive([run()], ist("2027-06-01"))).toBeUndefined();
});

test("days and the run window", () => {
  expect(daysLeftText(ist("2027-05-15", "23:59:59"), ist("2027-05-15", "08:00:00"))).toBe("Today");
  expect(daysLeftText(ist("2027-05-15", "23:59:59"), ist("2027-05-05", "23:00:00"))).toBe("11 days");
  expect(windowPercent(run(), ist("2027-04-01"))).toBe(0);
  expect(windowPercent(run(), ist("2027-05-04"))).toBe(50);
  expect(windowPercent(run(), ist("2027-06-01"))).toBe(100);
});
