/** Reviews, photos and enquiry forms: what is accepted, and how it is shown. Pure, with tests. */
import { normalizeEmail, normalizeIndianMobile } from "@/lib/auth-rules";
import type { FieldErrors } from "@/lib/checkout-rules";

export const PHOTO_CATEGORIES = [
  { value: "medals", label: "Medals" },
  { value: "finish", label: "Finish lines" },
  { value: "unboxing", label: "Unboxing" },
  { value: "group", label: "Group runs" },
  { value: "boards", label: "Boards" },
] as const;

/** Reviews show publicly once there are this many (design 06). The browser tests need only one. */
export const REVIEWS_NEEDED = process.env.STREION_TEST_DATES === "1" ? 1 : 6;

type Get = (name: string) => string;
type Parsed<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };
const done = <T>(value: T, errors: FieldErrors): Parsed<T> => (Object.keys(errors).length ? { ok: false, errors } : { ok: true, value });

export type ReviewInput = { stars: number; text: string; city: string | null };
export function parseReview(get: Get): Parsed<ReviewInput> {
  const errors: FieldErrors = {};
  const stars = /^[1-5]$/.test(get("stars")) ? Number(get("stars")) : 0;
  const text = get("text").trim();
  const city = get("city").trim();
  if (!stars) errors.stars = "Choose 1 to 5 stars.";
  if (text.length < 20) errors.text = "Write a sentence or two, at least 20 characters.";
  if (text.length > 1000) errors.text = "Keep it under 1,000 characters.";
  if (city.length > 60) errors.city = "Enter a shorter city name.";
  return done({ stars, text, city: city || null }, errors);
}

export type PhotoInput = { category: string; caption: string; eventId: string | null };
export function parsePhoto(get: Get): Parsed<PhotoInput> {
  const errors: FieldErrors = {};
  const category = PHOTO_CATEGORIES.find((c) => c.value === get("category"))?.value ?? "";
  const caption = get("caption").trim();
  const eventId = /^[0-9a-f-]{36}$/i.test(get("eventId")) ? get("eventId") : null;
  if (!category) errors.category = "Choose what the photo shows.";
  if (caption.length < 3 || caption.length > 60) errors.caption = "Write a caption of 3 to 60 characters.";
  if (get("consent") !== "on") errors.consent = "We can only show your photo if you agree.";
  return done({ category, caption, eventId }, errors);
}

function parsePerson(get: Get, errors: FieldErrors) {
  const name = get("name").trim();
  const email = normalizeEmail(get("email"));
  if (name.length < 2 || name.length > 80) errors.name = "Enter your name.";
  if (!email) errors.email = "Enter an email address like name@example.com.";
  return { name, email: email ?? "" };
}

export type ContactInput = { name: string; email: string; message: string };
export function parseContact(get: Get): Parsed<ContactInput> {
  const errors: FieldErrors = {};
  const person = parsePerson(get, errors);
  const message = get("message").trim();
  if (message.length < 10) errors.message = "Tell us a little more, at least 10 characters.";
  if (message.length > 3000) errors.message = "Keep it under 3,000 characters.";
  return done({ ...person, message }, errors);
}

export type TeamInput = { organisation: string; contactName: string; email: string; phone: string | null; groupSize: number; message: string | null };
export function parseTeam(get: Get): Parsed<TeamInput> {
  const errors: FieldErrors = {};
  const { name, email } = parsePerson(get, errors);
  const organisation = get("organisation").trim();
  const phone = get("phone").trim() ? normalizeIndianMobile(get("phone")) : null;
  const groupSize = /^\d{1,5}$/.test(get("groupSize").trim()) ? Number(get("groupSize")) : 0;
  const message = get("message").trim();
  if (organisation.length < 2 || organisation.length > 120) errors.organisation = "Enter the name of your company, school or club.";
  if (get("phone").trim() && !phone) errors.phone = "Enter a 10-digit Indian mobile number, or leave it empty.";
  if (groupSize < 2) errors.groupSize = "Enter roughly how many people, like 40.";
  if (message.length > 3000) errors.message = "Keep it under 3,000 characters.";
  return done({ organisation, contactName: name, email, phone, groupSize, message: message || null }, errors);
}

/** "Aarav Sharma" is shown as "Aarav S.": enough to feel real, not enough to look someone up. */
export function publicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : "";
  return last ? `${parts[0]} ${last.toUpperCase()}.` : parts[0];
}

export type RatingSummary = { count: number; average: string; shares: { stars: number; percent: number }[] };
export function ratingSummary(stars: readonly number[]): RatingSummary {
  const count = stars.length;
  const average = count ? (stars.reduce((a, b) => a + b, 0) / count).toFixed(1) : "0.0";
  return { count, average, shares: [5, 4, 3, 2, 1].map((s) => ({ stars: s, percent: count ? Math.round((stars.filter((x) => x === s).length / count) * 100) : 0 })) };
}
