/**
 * Date rules from docs/SPEC.md. All dates are Indian Standard Time (UTC+05:30, no daylight saving).
 *
 * - upcoming: before opens_at (Notify me)
 * - open:     opens_at to registration_closes_at (shown as Ongoing; register)
 * - closed:   registration_closes_at to the last proof deadline (listed under Past as
 *             "Registrations closed"; registered runners can still submit proof)
 * - past:     after that; shows returns_label, or "Will not return" for exclusives
 *
 * Proof deadline = start date + proof_days, capped at 7 days after the run window ends.
 * Start date = the day payment is confirmed, or the run window start if that is later.
 */

export const PROOF_GRACE_DAYS = 7;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type EventDates = {
  opensAt: Date;
  registrationClosesAt: Date;
  /** Calendar dates in IST, "YYYY-MM-DD" (Postgres `date`). */
  runWindowStart: string;
  runWindowEnd: string;
  proofDays: number;
  isExclusive: boolean;
  returnsLabel: string | null;
};

export type EventStatus = "upcoming" | "open" | "closed" | "past";

/** The IST calendar date ("YYYY-MM-DD") that an instant falls on. */
export function istDate(instant: Date): string {
  return new Date(instant.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The last instant of an IST calendar date (23:59:59.999 IST). */
export function endOfIstDay(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00+05:30`) + DAY_MS - 1);
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The latest proof deadline anyone can have for this event. */
export function lastProofDeadline(event: Pick<EventDates, "runWindowEnd">): Date {
  return endOfIstDay(addDays(event.runWindowEnd, PROOF_GRACE_DAYS));
}

export function eventStatus(event: EventDates, now: Date = new Date()): EventStatus {
  if (now < event.opensAt) return "upcoming";
  if (now <= event.registrationClosesAt) return "open";
  if (now <= lastProofDeadline(event)) return "closed";
  return "past";
}

/** What a past event says about coming back, or null while it is not past. */
export function returnLabel(event: EventDates, now: Date = new Date()): string | null {
  if (eventStatus(event, now) !== "past") return null;
  if (event.isExclusive) return "Will not return";
  return event.returnsLabel;
}

/** Start date for a registration whose payment was confirmed at `paidAt`. */
export function registrationStartDate(paidAt: Date, event: Pick<EventDates, "runWindowStart">): string {
  const paidDay = istDate(paidAt);
  return paidDay > event.runWindowStart ? paidDay : event.runWindowStart;
}

/** Proof deadline (end of that IST day) for a registration starting on `startDate`. */
export function proofDeadline(startDate: string, event: Pick<EventDates, "proofDays" | "runWindowEnd">): Date {
  const byDays = addDays(startDate, event.proofDays);
  const cap = addDays(event.runWindowEnd, PROOF_GRACE_DAYS);
  return endOfIstDay(byDays < cap ? byDays : cap);
}

/** Whole days left until the deadline, rounded up; 0 once it has passed. */
export function daysLeft(deadline: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / DAY_MS));
}
