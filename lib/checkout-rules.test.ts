import { describe, expect, test } from "vitest";
import { financialYear, invoiceNumber, parseCheckout, parseChoice } from "./checkout-rules";
import { matchState } from "./india";

const reader = (values: Record<string, string>) => (name: string) => values[name] ?? "";
const good = {
  fullName: "Aarav Sharma", phone: "98765 43210", line1: "Flat 12, Linking Road", landmark: "", city: "Mumbai",
  state: "Maharashtra", pincode: "400052", bibName: "AARAV", tshirtSize: "M", terms: "on",
};
const needs = { tshirt: true, adult: false, bib: true };

describe("choices", () => {
  const event = { distancesKm: [5, 10], activities: ["run"], hasTshirt: false };
  test("only what the event offers", () => {
    expect(parseChoice(reader({ distance: "10", activity: "run", tshirt: "1" }), event)).toEqual({ distanceKm: 10, activity: "run", tshirt: false });
    expect(parseChoice(reader({ distance: "21", activity: "run" }), event)).toBeNull();
    expect(parseChoice(reader({ distance: "10", activity: "cycle" }), event)).toBeNull();
    expect(parseChoice(reader({}), event)).toBeNull();
  });
});

describe("runner details", () => {
  test("accepts a complete form", () => {
    const result = parseCheckout(reader(good), needs);
    expect(result).toMatchObject({ ok: true, value: { bibName: "AARAV", tshirtSize: "M", address: { phone: "+919876543210", landmark: null } } });
  });
  test("names each problem", () => {
    const result = parseCheckout(reader({}), { ...needs, adult: true });
    expect(result.ok ? [] : Object.keys(result.errors).sort()).toEqual(
      ["adult", "bibName", "city", "fullName", "line1", "phone", "pincode", "state", "terms", "tshirtSize"],
    );
  });
  test("the terms box is always needed", () => {
    expect(parseCheckout(reader({ ...good, terms: "" }), needs)).toMatchObject({ ok: false, errors: { terms: expect.any(String) } });
  });
});

describe("invoice numbers", () => {
  test("follow the April to March financial year and fit GST's 16 characters", () => {
    expect(financialYear("2027-03-31")).toBe("2026-27");
    expect(financialYear("2027-04-01")).toBe("2027-28");
    expect(financialYear("2099-12-01")).toBe("2099-00");
    expect(invoiceNumber("2026-27", 1)).toBe("STR/26-27/00001");
    expect(invoiceNumber("2026-27", 99999).length).toBeLessThanOrEqual(16);
  });
});

test("state names from the PIN lookup match ours", () => {
  expect(matchState("Jammu & Kashmir")).toBe("Jammu and Kashmir");
  expect(matchState("Atlantis")).toBeNull();
});
