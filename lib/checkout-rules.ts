/** What checkout accepts from the browser. Pure, with tests. Amounts are never read from here. */
import { normalizeIndianMobile } from "./auth-rules";
import { INDIAN_STATES, isPincode } from "./india";
import type { RegistrationChoice } from "./registration";

export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type TshirtSize = (typeof TSHIRT_SIZES)[number];

export type AddressInput = {
  recipientName: string;
  phone: string;
  line1: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
};

type Get = (name: string) => string;
export type FieldErrors = Partial<Record<string, string>>;
type Parsed<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

/** The choices from /checkout/west?distance=21&activity=walk&tshirt=1, or null if this event doesn't offer them. */
export function parseChoice(
  get: Get,
  event: { distancesKm: readonly number[]; activities: readonly string[]; hasTshirt: boolean },
): RegistrationChoice | null {
  const distanceKm = Number(get("distance"));
  const activity = get("activity");
  if (!event.distancesKm.includes(distanceKm) || !event.activities.includes(activity)) return null;
  return { distanceKm, activity, tshirt: event.hasTshirt && get("tshirt") === "1" };
}

export function parseAddress(get: Get): Parsed<AddressInput> {
  const errors: FieldErrors = {};
  const recipientName = get("fullName").trim();
  const phone = normalizeIndianMobile(get("phone"));
  const line1 = get("line1").trim();
  const landmark = get("landmark").trim();
  const city = get("city").trim();
  const state = get("state").trim();
  const pincode = get("pincode").replace(/\s/g, "");
  if (recipientName.length < 2 || recipientName.length > 80) errors.fullName = "Enter your name as it should appear on your certificate.";
  if (!phone) errors.phone = "Enter a 10-digit Indian mobile number, like 98765 43210.";
  if (line1.length < 5 || line1.length > 200) errors.line1 = "Enter your house, building and street.";
  if (landmark.length > 200) errors.landmark = "Keep this under 200 characters.";
  if (!isPincode(pincode)) errors.pincode = "Enter a 6-digit PIN code.";
  if (city.length < 2 || city.length > 80) errors.city = "Enter your city or town.";
  if (!(INDIAN_STATES as readonly string[]).includes(state)) errors.state = "Choose your state.";
  if (Object.keys(errors).length || !phone) return { ok: false, errors };
  return { ok: true, value: { recipientName, phone, line1, landmark: landmark || null, city, state, pincode } };
}

export type CheckoutDetails = { address: AddressInput; bibName: string; tshirtSize: TshirtSize | null };

export function parseCheckout(get: Get, needs: { tshirt: boolean; adult: boolean; bib: boolean }): Parsed<CheckoutDetails> {
  const address = parseAddress(get);
  const errors: FieldErrors = address.ok ? {} : { ...address.errors };
  const bibName = get("bibName").trim();
  const size = TSHIRT_SIZES.find((s) => s === get("tshirtSize")) ?? null;
  if (needs.bib && (bibName.length < 1 || bibName.length > 20)) errors.bibName = "Enter a name of up to 20 characters.";
  if (needs.tshirt && !size) errors.tshirtSize = "Choose a t-shirt size.";
  if (needs.adult && get("adult") !== "on") errors.adult = "Streion accounts are for adults. Confirm that you are 18 or older.";
  if (get("terms") !== "on") errors.terms = "Tick this box to agree before you pay.";
  if (!address.ok || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { address: address.value, bibName, tshirtSize: needs.tshirt ? size : null } };
}

/** "2026-27" for any date from 1 April 2026 to 31 March 2027 (IST date, "YYYY-MM-DD"). */
export function financialYear(day: string): string {
  const [year, month] = day.split("-").map(Number);
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** "STR/26-27/00001". GST limits invoice numbers to 16 characters, so the year is shortened. */
export function invoiceNumber(year: string, n: number): string {
  return `STR/${year.slice(2)}/${String(n).padStart(5, "0")}`;
}
