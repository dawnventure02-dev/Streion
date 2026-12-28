/** What the dashboard says about each run (design 10). Pure, with tests. Never kilometres done: only status and days left. */
import type { BadgeTone } from "@/components/ui/Badge";
import { daysLeft, istDate } from "@/lib/event-status";
import { formatDateOnly, formatDay, plural } from "@/lib/format";
import { canSubmitProof, coversDistance } from "@/lib/proofs/rules";

export type ProofStatus = "in_review" | "approved" | "needs_clearer_photo" | "rejected";
export type RunState = {
  status: string;
  distanceKm: number;
  proofDeadline: Date | null;
  verifiedAt: Date | null;
  runWindowStart: string;
  runWindowEnd: string;
  /** Newest first. */
  proofs: readonly { status: ProofStatus; km: number }[];
};

export const FINISHED = ["verified", "shipped", "delivered"];
export const isFinished = (run: Pick<RunState, "status">) => FINISHED.includes(run.status);
/** Paid, and neither finished nor closed. */
export const isActive = (run: Pick<RunState, "status">) => run.status === "registered" || run.status === "proof_submitted";

const hasStarted = (run: RunState, now: Date) => istDate(now) >= run.runWindowStart;
const inReview = (run: RunState) => run.proofs.some((p) => p.status === "in_review");
/** Enough distance is approved or waiting for our review: the runner has nothing left to send. */
export const isWithUs = (run: RunState) =>
  inReview(run) && coversDistance(run.proofs.filter((p) => p.status === "approved" || p.status === "in_review").map((p) => p.km), run.distanceKm);
/** The daily job closes runs in the morning; until then the page already says so. */
const isOver = (run: RunState, now: Date) => run.status === "expired" || (isActive(run) && !canSubmitProof(run, now) && !inReview(run));

export function runBadge(run: RunState, now: Date): { tone: BadgeTone; label: string } {
  if (run.status === "verified") return { tone: "approved", label: "Approved" };
  if (run.status === "shipped") return { tone: "review", label: "Shipped" };
  if (run.status === "delivered") return { tone: "approved", label: "Delivered" };
  if (run.status === "rejected") return { tone: "attention", label: "Not accepted" };
  if (isOver(run, now)) return { tone: "sample", label: "Closed" };
  if (isWithUs(run)) return { tone: "review", label: "In review" };
  if (run.proofs[0]?.status === "needs_clearer_photo") return { tone: "attention", label: "Needs a clearer photo" };
  if (!hasStarted(run, now)) return { tone: "date", label: `Starts ${formatDateOnly(run.runWindowStart)}` };
  return { tone: "attention", label: "Awaiting proof" };
}

export type RunAction = "submit" | "track" | "certificate" | null;
export function runAction(run: RunState, now: Date): RunAction {
  if (run.status === "delivered") return "certificate";
  if (isFinished(run)) return "track";
  return canSubmitProof(run, now) && hasStarted(run, now) ? "submit" : null;
}

export const RUN_STEPS = ["Registered", "Run it", "Submit proof", "Verified", "Shipped", "Delivered"] as const;

/** Index of the step the runner is on; 6 when everything is done. */
export function currentStep(run: RunState, now: Date): number {
  if (run.status === "delivered") return 6;
  if (run.status === "shipped") return 5;
  if (run.status === "verified") return 4;
  if (isWithUs(run)) return 3;
  return run.proofs.length > 0 || istDate(now) > run.runWindowEnd ? 2 : 1;
}

/** "Proof by 31 Jan 2027" or "Finished 12 Jan 2027". */
export function deadlineOrFinish(run: RunState): string {
  if (run.verifiedAt) return `Finished ${formatDay(run.verifiedAt)}`;
  return run.proofDeadline ? `Proof by ${formatDay(run.proofDeadline)}` : "";
}

/** The run that needs attention first: one to send proof for before one waiting for us, then by deadline. */
export function pickActive<T extends RunState>(runs: readonly T[], now: Date): T | undefined {
  return runs
    .filter((r) => isActive(r) && !isOver(r, now))
    .sort((a, b) => Number(isWithUs(a)) - Number(isWithUs(b)) || a.proofDeadline!.getTime() - b.proofDeadline!.getTime())[0];
}

export function daysLeftText(deadline: Date, now: Date): string {
  return istDate(deadline) === istDate(now) ? "Today" : plural(daysLeft(deadline, now), "day");
}

/** How much of the run window has passed, 0 to 100. Time, not distance. */
export function windowPercent(run: Pick<RunState, "runWindowStart" | "runWindowEnd">, now: Date): number {
  const start = Date.parse(`${run.runWindowStart}T00:00:00+05:30`);
  const end = Date.parse(`${run.runWindowEnd}T23:59:59+05:30`);
  return Math.min(100, Math.max(0, Math.round(((now.getTime() - start) / (end - start)) * 100)));
}
