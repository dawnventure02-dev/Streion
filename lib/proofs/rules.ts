/** What counts as proof (docs/SPEC.md, "Proof submission and review"). Pure, with tests. */

const TRACKING = /^(utm_|fbclid|gclid|igsh|share_|_branch|si$|ref$)/i;

export type LinkResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * A shared activity link from an accepted app, cleaned up so the same activity always gives the same
 * text: that is how the database stops a link being used twice.
 */
export function parseProofLink(input: string, domains: readonly string[]): LinkResult {
  const raw = input.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { ok: false, error: "Paste the full link to your activity, starting with https://" };
  }
  const host = url.hostname.toLowerCase();
  const domain = domains.find((d) => host === d || host.endsWith(`.${d}`));
  if (!domain || url.username || url.password || url.port) {
    return { ok: false, error: "Use a link from Strava, Garmin Connect or Nike Run Club. For any other app, upload a screenshot." };
  }
  const path = url.pathname.replace(/\/+$/, "");
  if (!path) return { ok: false, error: "This is the app’s home page. Open your activity, choose Share, and paste that link." };
  // Strava serves one activity on several addresses (www, m, with or without a query).
  if (domain === "strava.com") return { ok: true, url: `https://www.strava.com${path}` };
  const kept = [...url.searchParams].filter(([key]) => !TRACKING.test(key)).sort(([a], [b]) => (a < b ? -1 : 1));
  const query = new URLSearchParams(kept).toString();
  return { ok: true, url: `https://${host}${path}${query ? `?${query}` : ""}` };
}

/** "21.1" -> 21.1, or null. Two decimals at most. */
export function parseDistance(input: string): number | null {
  const text = input.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const km = Number(text);
  return km >= 0.1 && km <= 500 ? km : null;
}

/** Why this activity date is not accepted, or null. All dates are IST, "YYYY-MM-DD". */
export function activityDateProblem(date: string, window: { runWindowStart: string; runWindowEnd: string }, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return "Choose the date of your activity.";
  if (date > today) return "This date is in the future.";
  if (date < window.runWindowStart || date > window.runWindowEnd) return "Choose a date inside the run window.";
  return null;
}

/** Can the runner still send proof? */
export function canSubmitProof(registration: { status: string; proofDeadline: Date | null }, now: Date): boolean {
  return (registration.status === "registered" || registration.status === "proof_submitted") && registration.proofDeadline !== null && now <= registration.proofDeadline;
}

/** Do the approved distances add up? Rounded to metres, because 0.1 + 0.2 is not 0.3 in floating point. */
export function coversDistance(approvedKm: readonly number[], distanceKm: number): boolean {
  return Math.round(approvedKm.reduce((a, b) => a + b, 0) * 1000) >= distanceKm * 1000;
}
