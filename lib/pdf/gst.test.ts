import { expect, test } from "vitest";
import { businessDetails, gstSplit } from "./gst";

test("tax inside the price, split by state", () => {
  expect(gstSplit(59_900, 18, false)).toEqual({ taxable: 50_763, cgst: 0, sgst: 0, igst: 9_137 });
  expect(gstSplit(59_900, 18, true)).toEqual({ taxable: 50_763, cgst: 4_568, sgst: 4_569, igst: 0 });
  for (const price of [1, 100, 39_900, 431_300]) {
    const s = gstSplit(price, 18, true);
    expect(s.taxable + s.cgst + s.sgst + s.igst).toBe(price);
  }
});

test("a tax invoice needs every business detail and a valid GSTIN", () => {
  const env = { BUSINESS_NAME: "Example Ltd", BUSINESS_ADDRESS: "1 Road", BUSINESS_STATE: "Maharashtra", BUSINESS_GSTIN: "27ABCDE1234F1Z5" };
  expect(businessDetails(env)?.gstin).toBe("27ABCDE1234F1Z5");
  expect(businessDetails({ ...env, BUSINESS_GSTIN: "123" })).toBeNull();
  expect(businessDetails({ ...env, BUSINESS_STATE: "" })).toBeNull();
});
