"use server";

import { getDb, schema } from "@/db";

export type NotifyState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * "Be first when a new region opens": save one email for the new-region announcement.
 * Saving twice is harmless (unique on email + kind). Rate limits and Turnstile come in Step 12.
 */
export async function requestNewRegionEmail(_prev: NotifyState, formData: FormData): Promise<NotifyState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) {
    return { ok: false, message: "Enter an email address like name@example.com." };
  }
  const db = await getDb();
  await db.insert(schema.notifyRequests).values({ email, kind: "new_region" }).onConflictDoNothing();
  return { ok: true, message: "Done. We’ll email you once, when the next region opens." };
}
