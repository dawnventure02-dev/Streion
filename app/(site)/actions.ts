"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { eventStatus } from "@/lib/event-status";
import { TOO_MANY, tooMany } from "@/lib/guard";

export type NotifyState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BAD_EMAIL: NotifyState = { ok: false, message: "Enter an email address like name@example.com." };

/** The submitted email, lower-cased, or null if it isn't one. */
function readEmail(formData: FormData): string | null {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  return EMAIL.test(email) && email.length <= 254 ? email : null;
}

/** "Notify me" on an upcoming event: one email on the day it opens (sent by the daily job). */
export async function requestEventReminder(slug: string, _prev: NotifyState, formData: FormData): Promise<NotifyState> {
  const email = readEmail(formData);
  if (!email) return BAD_EMAIL;
  if (await tooMany("notify", email)) return { ok: false, message: TOO_MANY };
  const db = await getDb();
  const { events, notifyRequests } = schema;
  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.slug, String(slug)), eq(events.isPublished, true)));
  if (!event) return { ok: false, message: "We couldn’t find this event." };
  if (eventStatus(event) !== "upcoming") {
    return { ok: false, message: "This event has already opened. Refresh the page to see it." };
  }
  await db.insert(notifyRequests).values({ email, eventId: event.id, kind: "event_opens" }).onConflictDoNothing();
  return { ok: true, message: "Done. We’ll email you the day it opens." };
}

/**
 * "Be first when a new region opens": save one email for the new-region announcement.
 * Saving twice is harmless (unique on email + kind).
 */
export async function requestNewRegionEmail(_prev: NotifyState, formData: FormData): Promise<NotifyState> {
  const email = readEmail(formData);
  if (!email) return BAD_EMAIL;
  if (await tooMany("notify", email)) return { ok: false, message: TOO_MANY };
  const db = await getDb();
  await db.insert(schema.notifyRequests).values({ email, kind: "new_region" }).onConflictDoNothing();
  return { ok: true, message: "Done. We’ll email you once, when the next region opens." };
}
