/** What a runner chooses in the Register section. Pure, so it can be tested without a page. */

export type EntryPrices = { entryPaise: number; tshirtPaise: number | null };
export type RegistrationChoice = { distanceKm: number; activity: string; tshirt: boolean };

export const DISTANCE_NAMES: Record<number, string> = {
  5: "A brisk walk",
  10: "Classic",
  21: "Half marathon",
  26: "One for the 26th",
  42: "Full marathon",
};

export const ACTIVITY_NAMES: Record<string, string> = { run: "Run", walk: "Walk", cycle: "Cycle" };

/** The distance already selected when the Register section opens. */
export function defaultDistance(distancesKm: readonly number[]): number {
  const distances = [...distancesKm].sort((a, b) => a - b);
  // TODO(human): decide which distance to pre-select (listed in docs/HANDOFF.md).
  return distances.includes(10) ? 10 : distances[0];
}

export function totalPaise(prices: EntryPrices, choice: Pick<RegistrationChoice, "tshirt">): number {
  return prices.entryPaise + (choice.tshirt ? (prices.tshirtPaise ?? 0) : 0);
}

/** Checkout gets the choices, never an amount: it looks the prices up again on the server. */
export function checkoutHref(slug: string, choice: RegistrationChoice): string {
  const params = new URLSearchParams({ distance: String(choice.distanceKm), activity: choice.activity });
  if (choice.tshirt) params.set("tshirt", "1");
  return `/checkout/${slug}?${params}`;
}
