"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { refreshTags } from "@/lib/refresh-tags";
import { getDb, schema } from "@/db";
import { erasePersonalData } from "@/lib/account/service";
import { getAuth, requireUser } from "@/lib/auth";
import { normalizeEmail, normalizeIndianMobile } from "@/lib/auth-rules";
import { parseAddress, type FieldErrors } from "@/lib/checkout-rules";
import { eventStatus } from "@/lib/event-status";
import { saveDefaultAddress } from "@/lib/orders/orders";
import { reportDamage } from "@/lib/damage";
import { removeFiles } from "@/lib/storage";
import { acceptUpload, ImageError } from "@/lib/storage/images";

/** Dashboard actions. Each one checks who is asking, and touches only that runner's rows. */

export type SaveState = { ok: boolean; message?: string; errors?: FieldErrors; values?: Record<string, string> } | null;

const read = (fd: FormData) => (name: string) => String(fd.get(name) ?? "");
const typed = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]);

export async function remindMe(slug: string, _prev: string | null): Promise<string> {
  void _prev;
  const user = await requireUser();
  const db = await getDb();
  const [event] = await db.select().from(schema.events).where(and(eq(schema.events.slug, String(slug)), eq(schema.events.isPublished, true)));
  if (!event || eventStatus(event) !== "upcoming") return "This run has already opened.";
  await db.insert(schema.notifyRequests).values({ email: user.email, userId: user.id, eventId: event.id, kind: "event_opens" }).onConflictDoNothing();
  return "Done. We’ll email you when it opens.";
}

export async function saveDetails(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const user = await requireUser("/dashboard/profile");
  const get = read(fd);
  const values = typed(fd);
  const fullName = get("fullName").trim();
  const bibName = get("bibName").trim();
  const phone = normalizeIndianMobile(get("phone"));
  const errors: FieldErrors = {};
  if (fullName.length < 2 || fullName.length > 80) errors.fullName = "Enter your name as it should appear on your certificate.";
  if (bibName.length > 20) errors.bibName = "Enter a name of up to 20 characters.";
  if (!phone) errors.phone = "Enter a 10-digit Indian mobile number, like 98765 43210.";
  if (Object.keys(errors).length) return { ok: false, errors, values };
  const db = await getDb();
  const [taken] = await db.select({ userId: schema.profiles.userId }).from(schema.profiles).where(eq(schema.profiles.phone, phone!));
  if (taken && taken.userId !== user.id) return { ok: false, errors: { phone: "This number is already on another account." }, values };
  await db.update(schema.profiles).set({ fullName, bibName: bibName || null, phone }).where(eq(schema.profiles.userId, user.id));
  refreshTags("reviews"); // reviews and photos show the first name
  refreshTags("gallery");
  refresh();
  return { ok: true, message: "Saved.", values };
}

export async function saveAddress(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const user = await requireUser("/dashboard/profile");
  const values = typed(fd);
  const parsed = parseAddress(read(fd));
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values };
  await saveDefaultAddress(await getDb(), user.id, parsed.value);
  return { ok: true, message: "Saved. Parcels already being packed keep the old address.", values };
}

const SETTINGS = { reminderEmails: "reminderEmails", galleryConsent: "galleryConsent", emailOptIn: "emailOptIn" } as const;
export type Setting = keyof typeof SETTINGS;

export async function saveSetting(name: Setting, on: boolean) {
  const user = await requireUser("/dashboard/profile");
  if (!Object.hasOwn(SETTINGS, name)) return;
  await (await getDb())
    .update(schema.profiles)
    .set({ [SETTINGS[name]]: on === true })
    .where(eq(schema.profiles.userId, user.id));
  if (name === "galleryConsent") refreshTags("gallery"); // photos appear or disappear at once
  refresh();
}

export async function deleteAccount(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const user = await requireUser("/dashboard/profile");
  if (normalizeEmail(fd.get("email")) !== user.email) return { ok: false, errors: { email: "This doesn’t match your account’s email." } };
  const files = await erasePersonalData(await getDb(), user.id, user.email);
  // Photos move between the two stores when they are approved or hidden: clear both.
  await removeFiles("proofs", [...files.proofs, ...files.gallery]);
  await removeFiles("gallery", [...files.proofs, ...files.gallery]);
  const auth = await getAuth();
  await auth.deleteAccount(user.id, user.email);
  await auth.signOut();
  refreshTags("gallery");
  refreshTags("reviews");
  redirect("/account-deleted");
}

export async function sendDamageReport(shipmentId: string, uploadedPath: string, note: string): Promise<SaveState> {
  const user = await requireUser("/dashboard/shipments");
  const text = String(note).trim().slice(0, 300);
  if (text.length < 5) return { ok: false, errors: { note: "Tell us briefly what’s wrong." }, values: { note: text } };
  let photo: string;
  try {
    photo = await acceptUpload(user.id, String(uploadedPath), "proofs");
  } catch (e) {
    if (e instanceof ImageError) return { ok: false, errors: { file: e.message }, values: { note: text } };
    throw e;
  }
  const saved = /^[0-9a-f-]{36}$/i.test(String(shipmentId)) && (await reportDamage(await getDb(), user.id, shipmentId, text, photo, new Date()));
  if (!saved) {
    await removeFiles("proofs", [photo]);
    return { ok: false, message: "This parcel can’t be reported any more. Please contact us.", values: { note: text } };
  }
  refresh();
  return { ok: true };
}
