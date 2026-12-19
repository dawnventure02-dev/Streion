import { describe, expect, test } from "vitest";
import { formatRupees } from "./format";
import { checkoutHref, defaultDistance, totalPaise } from "./registration";

describe("register section", () => {
  const prices = { entryPaise: 79_900, tshirtPaise: 39_900 };

  test("adds the t-shirt only when it is chosen and sold", () => {
    expect(totalPaise(prices, { tshirt: false })).toBe(79_900);
    expect(totalPaise(prices, { tshirt: true })).toBe(119_800);
    expect(totalPaise({ entryPaise: 69_900, tshirtPaise: null }, { tshirt: true })).toBe(69_900);
  });

  test("pre-selects a distance the event really offers", () => {
    for (const offered of [[5, 10, 21, 42], [42, 21], [5, 10, 26]]) {
      expect(offered).toContain(defaultDistance(offered));
    }
  });

  test("shows rupees without empty paise", () => {
    expect(formatRupees(119_800)).toBe("₹1,198");
    expect(formatRupees(79_950)).toBe("₹799.50");
  });

  test("sends choices to checkout, never an amount", () => {
    const href = checkoutHref("west", { distanceKm: 10, activity: "walk", tshirt: true });
    expect(href).toBe("/checkout/west?distance=10&activity=walk&tshirt=1");
    expect(checkoutHref("west", { distanceKm: 5, activity: "run", tshirt: false })).toBe("/checkout/west?distance=5&activity=run");
  });
});
