import { describe, expect, test } from "vitest";
import { ist } from "@/db/seed-data";
import { passBySlug, passCovers, passSale } from "./passes";

describe("passes", () => {
  test("go on sale in stages, in Indian time", () => {
    expect(passSale("founders_pass", ist("2027-01-29", "23:59:59"), 0)).toBe("soon");
    expect(passSale("founders_pass", ist("2027-01-30"), 0)).toBe("on_sale");
    expect(passSale("founders_pass", ist("2027-02-26", "23:59:59"), 0)).toBe("on_sale");
    expect(passSale("founders_pass", ist("2027-02-27"), 0)).toBe("ended");
    expect(passSale("series_pass", ist("2027-02-27"), 0)).toBe("on_sale");
    expect(passSale("series_pass", ist("2027-04-29"), 0)).toBe("ended");
  });

  test("the Founders Pass stops at 300", () => {
    expect(passSale("founders_pass", ist("2027-02-01"), 299)).toBe("on_sale");
    expect(passSale("founders_pass", ist("2027-02-01"), 300)).toBe("sold_out");
    expect(passSale("series_pass", ist("2027-03-01"), 5000)).toBe("on_sale");
  });

  test("the Series Pass leaves out the first medal", () => {
    const holi = { regionSlug: "gangetic-plains", isCatchUp: false };
    expect(passCovers("founders_pass", holi, [], [])).toBe(true);
    expect(passCovers("series_pass", holi, [], [])).toBe(false);
  });

  test("one entry per region, and one missed medal in the catch-up window", () => {
    const west = { regionSlug: "west", isCatchUp: false };
    const westLate = { regionSlug: "west", isCatchUp: true };
    expect(passCovers("founders_pass", west, [west], [])).toBe(false);
    expect(passCovers("founders_pass", westLate, [west], [])).toBe(true); // registered, never finished
    expect(passCovers("founders_pass", westLate, [west], ["west"])).toBe(false);
    expect(passCovers("founders_pass", westLate, [{ regionSlug: "east", isCatchUp: true }], [])).toBe(false);
  });

  test("slugs", () => {
    expect(passBySlug("founders")).toBe("founders_pass");
    expect(passBySlug("nope")).toBeNull();
  });
});
