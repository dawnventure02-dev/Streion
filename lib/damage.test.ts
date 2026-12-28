import { expect, test } from "vitest";
import { canReportDamage } from "./damage";

test("damage can be reported once, within 48 hours of delivery", () => {
  const deliveredAt = new Date("2027-06-01T10:00:00Z");
  const s = { status: "delivered", deliveredAt, damageReportedAt: null };
  expect(canReportDamage(s, new Date("2027-06-03T10:00:00Z"))).toBe(true);
  expect(canReportDamage(s, new Date("2027-06-03T10:00:01Z"))).toBe(false);
  expect(canReportDamage({ ...s, damageReportedAt: deliveredAt }, deliveredAt)).toBe(false);
  expect(canReportDamage({ ...s, status: "shipped", deliveredAt: null }, deliveredAt)).toBe(false);
});
