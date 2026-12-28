/**
 * Season 1 passes ("Season 1 calendar and pass timeline"). A pass pre-pays the entry fee for the
 * medals it covers. The runner still registers for each run, one entry per region, and must complete it.
 * One missed medal carries over into the catch-up window. Prices live in `products`, never here.
 */
import { endOfIstDay } from "./event-status";

export type PassKind = "founders_pass" | "series_pass";

/** Region slugs in the order the season's medals open (not the number on the board piece). */
export const SEASON_ORDER = ["gangetic-plains", "west", "east", "central", "himalayas", "northeast", "south", "northwest"] as const;

export const FOUNDERS_CAP = 300;
export const CARRY_OVERS_PER_PASS = 1;

const startOfIstDay = (day: string) => new Date(`${day}T00:00:00+05:30`);

export const PASSES: Record<PassKind, { slug: string; name: string; from: string; to: string; regions: readonly string[]; cap: number | null }> = {
  founders_pass: { slug: "founders", name: "Founders Pass", from: "2027-01-30", to: "2027-02-26", regions: SEASON_ORDER, cap: FOUNDERS_CAP },
  series_pass: { slug: "series", name: "Series Pass", from: "2027-02-27", to: "2027-04-28", regions: SEASON_ORDER.slice(1), cap: null },
};

export function passBySlug(slug: string): PassKind | null {
  return (Object.keys(PASSES) as PassKind[]).find((k) => PASSES[k].slug === slug) ?? null;
}

export type PassSale = "soon" | "on_sale" | "sold_out" | "ended";

/** `sold` counts paid passes of this kind, plus checkouts that are still in progress. */
export function passSale(kind: PassKind, now: Date, sold: number): PassSale {
  const pass = PASSES[kind];
  if (now < startOfIstDay(pass.from)) return "soon";
  if (now > endOfIstDay(pass.to)) return "ended";
  return pass.cap !== null && sold >= pass.cap ? "sold_out" : "on_sale";
}

export type PassEntry = { regionSlug: string; isCatchUp: boolean };

/**
 * Can this pass pay for this entry? `used` are the entries it has already paid for.
 * Live runs: once per covered region. Catch-up: one covered region the pass has not paid for before,
 * or whose live run was not finished (`finished` lists regions with a medal).
 */
export function passCovers(kind: PassKind, entry: PassEntry, used: readonly PassEntry[], finished: readonly string[]): boolean {
  if (!PASSES[kind].regions.includes(entry.regionSlug)) return false;
  if (used.some((u) => u.regionSlug === entry.regionSlug && u.isCatchUp === entry.isCatchUp)) return false;
  if (!entry.isCatchUp) return true;
  if (finished.includes(entry.regionSlug)) return false;
  return used.filter((u) => u.isCatchUp).length < CARRY_OVERS_PER_PASS;
}
