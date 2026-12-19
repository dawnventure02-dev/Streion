/**
 * Selection rules for FilterChips.
 *
 * Used on /events (status: All, Ongoing, Upcoming, Past, Exclusive; activity: Run, Walk; distance: 5, 10, 21 km),
 * /gallery and /reviews filters, and the dashboard "My runs" tabs. The result is also written to the URL
 * (?status=upcoming&distance=10,21), so it must be a plain list of values.
 */
export type ChipMode = "single" | "multi";

export type ChipRules = {
  /** "single": at most one chip on (like tabs). "multi": any number on (like checkboxes). */
  mode: ChipMode;
  /**
   * Optional catch-all chip, such as "all". When present, it means "no filter":
   * it never appears together with other values.
   */
  allValue?: string;
};

/**
 * Return the selected values after the user clicks `clicked`. Never mutates `current`.
 *
 * - Clicking the catch-all chip clears every other chip.
 * - Single mode: clicking another chip switches to it; clicking the chip that is already on
 *   returns to the catch-all, or stays on (like a tab) when there is no catch-all.
 * - Multi mode: toggles the chip; the catch-all is dropped as soon as a specific chip is on,
 *   and comes back when the last specific chip is turned off, so the row never shows "nothing".
 */
export function nextSelection(current: readonly string[], clicked: string, rules: ChipRules): string[] {
  const { mode, allValue } = rules;
  if (allValue !== undefined && clicked === allValue) return [allValue];

  const isOn = current.includes(clicked);

  if (mode === "single") {
    if (!isOn) return [clicked];
    return allValue !== undefined ? [allValue] : [clicked];
  }

  const specific = current.filter((v) => v !== allValue && v !== clicked);
  const next = isOn ? specific : [...specific, clicked];
  return next.length === 0 && allValue !== undefined ? [allValue] : next;
}
