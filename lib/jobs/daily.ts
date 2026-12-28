/**
 * The daily job (docs/SPEC.md: reminders, deadlines, Notify me). Runs once a morning; running it twice
 * sends nothing twice, because every email first claims a key in `sent_messages`.
 */
import { and, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, sql } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { messages } from "@/lib/email/messages";
import type { Message } from "@/lib/email/render";
import { addDays, istDate } from "@/lib/event-status";
import { coversDistance } from "@/lib/proofs/rules";

export type DailyDeps = {
  db: Db;
  now: Date;
  origin: string;
  send: (to: string, message: Message) => Promise<boolean>;
  removeFiles: (paths: string[]) => Promise<void>;
};
export type DailyResult = { emails: number; failed: number; expired: number; screenshotsRemoved: number };

const KEEP_SCREENSHOTS_MONTHS = 12;
const calendarDaysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export async function runDailyJob({ db, now, origin, send, removeFiles }: DailyDeps): Promise<DailyResult> {
  const result: DailyResult = { emails: 0, failed: 0, expired: 0, screenshotsRemoved: 0 };
  const today = istDate(now);

  async function once(key: string, to: string, message: Message) {
    const claimed = await db.insert(schema.sentMessages).values({ key, sentAt: now }).onConflictDoNothing().returning({ key: schema.sentMessages.key });
    if (claimed.length === 0) return;
    if (await send(to, message)) result.emails += 1;
    else {
      result.failed += 1;
      await db.delete(schema.sentMessages).where(eq(schema.sentMessages.key, key)); // try again tomorrow
    }
  }

  // Runs in progress: "starts today", then reminders 7 days, 2 days and on the day.
  const active = await db
    .select({ registration: schema.registrations, event: schema.events, email: authUsers.email, reminders: schema.profiles.reminderEmails })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .innerJoin(authUsers, eq(authUsers.id, schema.registrations.userId))
    .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.registrations.userId))
    .where(and(inArray(schema.registrations.status, ["registered", "proof_submitted"]), isNotNull(schema.registrations.proofDeadline)));
  // Distance already approved or waiting for review. Enough of it means there is nothing to remind about.
  const sent = new Map<string, number[]>();
  for (const p of await db
    .select({ id: schema.proofs.registrationId, km: schema.proofs.claimedDistanceKm })
    .from(schema.proofs)
    .where(inArray(schema.proofs.status, ["approved", "in_review"]))) {
    sent.set(p.id, [...(sent.get(p.id) ?? []), Number(p.km)]);
  }
  for (const { registration: r, event, email, reminders } of active) {
    const deadline = r.proofDeadline!;
    if (!email || deadline < now) continue;
    const run = { ...event, distanceKm: r.distanceKm, proofDeadline: deadline, bibNumber: r.bibNumber };
    if (event.runWindowStart === today) await once(`starts:${r.id}`, email, messages.runStartsToday(origin, run));
    const days = calendarDaysBetween(today, istDate(deadline));
    if (reminders && !coversDistance(sent.get(r.id) ?? [], r.distanceKm) && (days === 7 || days === 2 || days === 0)) {
      await once(`reminder-${days}:${r.id}`, email, messages.proofReminder(origin, run, days, r.id));
    }
  }

  // Past the deadline with nothing left to review: the run closes. Proof still in review gets its answer first.
  const closing = await db
    .update(schema.registrations)
    .set({ status: "expired", updatedAt: now })
    .where(
      and(
        inArray(schema.registrations.status, ["registered", "proof_submitted"]),
        lt(schema.registrations.proofDeadline, now),
        sql`not exists (select 1 from proofs p where p.registration_id = ${schema.registrations.id} and p.status = 'in_review')`,
      ),
    )
    .returning({ id: schema.registrations.id });
  result.expired = closing.length;
  // Read them back rather than using `closing`, so an email that failed yesterday is tried again.
  const expired = await db
    .select({ id: schema.registrations.id, title: schema.events.title, email: authUsers.email })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .innerJoin(authUsers, eq(authUsers.id, schema.registrations.userId))
    .where(and(eq(schema.registrations.status, "expired"), gt(schema.registrations.updatedAt, new Date(now.getTime() - 3 * 86_400_000))));
  for (const e of expired) if (e.email) await once(`expired:${e.id}`, e.email, messages.expired(origin, e.title));

  // Notify me: people waiting for one event.
  const waiting = await db
    .select({ request: schema.notifyRequests, event: schema.events })
    .from(schema.notifyRequests)
    .innerJoin(schema.events, eq(schema.events.id, schema.notifyRequests.eventId))
    .where(and(eq(schema.notifyRequests.kind, "event_opens"), isNull(schema.notifyRequests.notifiedAt), eq(schema.events.isPublished, true), lte(schema.events.opensAt, now), gte(schema.events.registrationClosesAt, now)));
  const done = (id: string) => db.update(schema.notifyRequests).set({ notifiedAt: now }).where(eq(schema.notifyRequests.id, id));
  for (const { request, event } of waiting) {
    if (await send(request.email, messages.eventOpen(origin, event.title, event.slug))) {
      result.emails += 1;
      await done(request.id);
    } else result.failed += 1;
  }

  // New regions: one email for each request, and one per region for accounts that opted in.
  const opened = await db
    .select()
    .from(schema.events)
    .where(and(eq(schema.events.type, "region"), eq(schema.events.isPublished, true), eq(schema.events.isCatchUp, false), lte(schema.events.opensAt, now), gt(schema.events.opensAt, new Date(now.getTime() - 3 * 86_400_000))));
  for (const event of opened) {
    const oneOff = await db
      .select()
      .from(schema.notifyRequests)
      .where(and(eq(schema.notifyRequests.kind, "new_region"), isNull(schema.notifyRequests.notifiedAt), lt(schema.notifyRequests.createdAt, event.opensAt)));
    for (const request of oneOff) {
      if (await send(request.email, messages.eventOpen(origin, event.title, event.slug))) {
        result.emails += 1;
        await done(request.id);
      } else result.failed += 1;
    }
    const optedIn = await db
      .select({ id: schema.profiles.userId, email: authUsers.email })
      .from(schema.profiles)
      .innerJoin(authUsers, eq(authUsers.id, schema.profiles.userId))
      .where(eq(schema.profiles.emailOptIn, true));
    for (const user of optedIn) {
      if (!user.email) continue;
      const message = messages.eventOpen(origin, event.title, event.slug);
      await once(`region:${event.id}:${user.id}`, user.email, { ...message, lines: ["You asked for news when a new region opens. Registrations are open now."], footnote: "Turn these emails off in your profile at any time." });
    }
  }

  // Privacy: screenshots go 12 months after the run was verified. The proof row stays, without its image.
  const cutoff = `${addDays(today, -KEEP_SCREENSHOTS_MONTHS * 30.5 - 1)}T00:00:00+05:30`;
  const old = await db
    .select({ id: schema.proofs.id, path: schema.proofs.filePath })
    .from(schema.proofs)
    .innerJoin(schema.registrations, eq(schema.registrations.id, schema.proofs.registrationId))
    .where(and(isNotNull(schema.proofs.filePath), sql`${schema.proofs.filePath} <> 'deleted'`, lt(schema.registrations.verifiedAt, new Date(cutoff))))
    .limit(500);
  if (old.length) {
    await removeFiles(old.map((o) => o.path!));
    await db.update(schema.proofs).set({ filePath: "deleted" }).where(inArray(schema.proofs.id, old.map((o) => o.id)));
    result.screenshotsRemoved = old.length;
  }

  // Deleted accounts: forget the delivery address once the parcel has arrived.
  await db.execute(sql`
    update shipments s set address = '{}'::jsonb
    where s.status = 'delivered' and s.address <> '{}'::jsonb and (
      exists (select 1 from registrations r where r.id = s.registration_id and r.user_id is null)
      or exists (select 1 from orders o where o.id = s.order_id and o.user_id is null))`);
  await db.delete(schema.rateLimits).where(lt(schema.rateLimits.resetsAt, now));
  return result;
}
