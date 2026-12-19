/** Display formatting. Dates are shown in Indian Standard Time. */

const TZ = "Asia/Kolkata";

/** [5, 10, 21, 42] -> "5, 10, 21 or 42 km". */
export function formatDistances(km: readonly number[]): string {
  const sorted = [...km].sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  if (sorted.length === 1) return `${sorted[0]} km`;
  return `${sorted.slice(0, -1).join(", ")} or ${sorted[sorted.length - 1]} km`;
}

/** "Feb 2027" */
export function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: TZ }).format(date);
}

/** "10 Feb 2027" */
export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }).format(date);
}

/** A Postgres date ("2027-01-20") -> "20 Jan 2027". */
export function formatDateOnly(day: string): string {
  return formatDay(new Date(`${day}T12:00:00+05:30`));
}

/** Two Postgres dates -> "20 to 31 Jan 2027", "15 Nov 2026 to 10 Feb 2027". */
export function formatDateRange(start: string, end: string): string {
  const [ys, ms] = start.split("-");
  const [ye, me] = end.split("-");
  const endText = formatDateOnly(end);
  if (ys === ye && ms === me) return `${Number(start.slice(8))} to ${endText}`;
  if (ys === ye) return `${formatDateOnly(start).replace(` ${ys}`, "")} to ${endText}`;
  return `${formatDateOnly(start)} to ${endText}`;
}

/** 79900 paise -> "₹799". Only RegisterSection and checkout may show prices. */
export function formatRupees(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
