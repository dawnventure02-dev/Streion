// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { ist } from "@/db/seed-data";
import type { Message } from "@/lib/email/render";
import { runDailyJob } from "@/lib/jobs/daily";
import { proofDeadline } from "@/lib/event-status";
import { reviewProof, submitProof } from "./service";

let client: PGlite;
let db: Db;
let serial = 0;
const duringRun = ist("2027-05-01", "18:00:00"); // Konkan: run window 29 April to 8 May, proof by 15 May
const REVIEWER = "00000000-0000-4000-8000-0000000000ff";

async function runner(options: { distanceKm?: number; slug?: string } = {}) {
  const userId = `00000000-0000-4000-9000-${String(++serial).padStart(12, "0")}`;
  const email = `runner${serial}@example.com`;
  await client.query(`insert into auth.users (id, email) values ($1, $2)`, [userId, email]);
  await db.insert(schema.profiles).values({ userId, fullName: "Aarav Sharma" });
  await db.insert(schema.addresses).values({ userId, recipientName: "Aarav Sharma", phone: "+919876543210", line1: "Flat 12", city: "Mumbai", state: "Maharashtra", pincode: "400052", isDefault: true });
  const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, options.slug ?? "west"));
  const [registration] = await db
    .insert(schema.registrations)
    .values({
      userId, eventId: event.id, distanceKm: options.distanceKm ?? 21, activity: "run", status: "registered", startDate: event.runWindowStart,
      proofDeadline: proofDeadline(event.runWindowStart, event), termsVersionAccepted: "x", privacyVersionAccepted: "x",
    })
    .returning();
  return { userId, email, id: registration.id };
}
const link = (url: string, km: number, activityDate = "2027-04-30") => ({ kind: "link" as const, url, claimedDistanceKm: km, activityDate });
const statusOf = async (id: string) => (await db.select().from(schema.registrations).where(eq(schema.registrations.id, id)))[0].status;
const proofIds = async (id: string) => (await db.select().from(schema.proofs).where(eq(schema.proofs.registrationId, id)).orderBy(schema.proofs.createdAt)).map((p) => p.id);

beforeAll(async () => {
  ({ client, db } = await createLocalDb());
  await client.query(`insert into auth.users (id, email) values ($1, 'reviewer@example.com')`, [REVIEWER]);
}, 60_000);
afterAll(() => client?.close());

describe("sending proof", () => {
  test("only for your own run, inside the window, and each link once", async () => {
    const a = await runner();
    const b = await runner();
    await expect(submitProof(db, b.userId, a.id, link("https://www.strava.com/activities/1", 21), duringRun)).rejects.toThrow(/find this registration/);
    await expect(submitProof(db, a.userId, a.id, link("https://www.strava.com/activities/1", 21, "2027-04-01"), duringRun)).rejects.toThrow(/run window/);
    await submitProof(db, a.userId, a.id, link("https://www.strava.com/activities/1", 21), duringRun);
    expect(await statusOf(a.id)).toBe("proof_submitted");
    await expect(submitProof(db, b.userId, b.id, link("https://www.strava.com/activities/1", 21), duringRun)).rejects.toThrow(/already been used/);
    expect(await statusOf(b.id)).toBe("registered"); // the failed attempt changed nothing
    await expect(submitProof(db, b.userId, b.id, link("https://www.strava.com/activities/2", 21), ist("2027-05-16"))).rejects.toThrow(/no longer/);
  });
});

describe("reviewing proof", () => {
  test("approved activities add up; the last one verifies the run", async () => {
    const r = await runner();
    await submitProof(db, r.userId, r.id, link("https://www.strava.com/activities/10", 11), duringRun);
    await submitProof(db, r.userId, r.id, link("https://www.strava.com/activities/11", 10), duringRun);
    const [first, second] = await proofIds(r.id);
    expect(await reviewProof(db, REVIEWER, first, { status: "approved" }, duringRun)).toMatchObject({ verified: false });
    expect(await statusOf(r.id)).toBe("proof_submitted");
    expect(await reviewProof(db, REVIEWER, second, { status: "approved" }, duringRun)).toMatchObject({ verified: true, medals: 1 });
    expect(await statusOf(r.id)).toBe("verified");
    expect(await db.select().from(schema.shipments).where(eq(schema.shipments.registrationId, r.id))).toHaveLength(1);
    expect(await db.select().from(schema.certificates).where(eq(schema.certificates.registrationId, r.id))).toHaveLength(1);
    await expect(reviewProof(db, REVIEWER, second, { status: "approved" }, duringRun)).rejects.toThrow(/already reviewed/);
  });

  test("a rejection needs a reason, frees the link, and nobody reviews themself", async () => {
    const r = await runner({ distanceKm: 5 });
    await submitProof(db, r.userId, r.id, link("https://www.strava.com/activities/20", 5), duringRun);
    const [id] = await proofIds(r.id);
    await expect(reviewProof(db, r.userId, id, { status: "approved" }, duringRun)).rejects.toThrow(/your own/);
    await expect(reviewProof(db, REVIEWER, id, { status: "rejected", reason: " " }, duringRun)).rejects.toThrow(/why/);
    await reviewProof(db, REVIEWER, id, { status: "rejected", reason: "The activity is private." }, duringRun);
    await submitProof(db, r.userId, r.id, link("https://www.strava.com/activities/20", 5), duringRun);
    expect(await proofIds(r.id)).toHaveLength(2);
  });

  test("a second finish in the same region doesn't add a second piece", async () => {
    const r = await runner({ distanceKm: 5 });
    const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, "west"));
    const [again] = await db.insert(schema.registrations).values({ userId: r.userId, eventId: event.id, distanceKm: 5, activity: "run", status: "registered", proofDeadline: ist("2027-05-15"), termsVersionAccepted: "x", privacyVersionAccepted: "x" }).returning();
    for (const [n, id] of [r.id, again.id].entries()) {
      await submitProof(db, r.userId, id, link(`https://www.strava.com/activities/3${n}`, 5), duringRun);
      expect(await reviewProof(db, REVIEWER, (await proofIds(id))[0], { status: "approved" }, duringRun)).toMatchObject({ verified: true, medals: 1 });
    }
  });
});

describe("the daily job", () => {
  const outbox: { to: string; message: Message }[] = [];
  const run = (now: Date, ok = true) =>
    runDailyJob({ db, now, origin: "https://example.com", send: async (to, message) => (ok && outbox.push({ to, message }), ok), removeFiles: async () => {} });
  const subjects = (email: string) => outbox.filter((m) => m.to === email).map((m) => m.message.subject);

  test("reminds, then closes a run without proof, and repeats nothing", async () => {
    const quiet = await runner({ distanceKm: 10 });
    const partly = await runner({ distanceKm: 21 });
    const done = await runner({ distanceKm: 5 });
    await submitProof(db, partly.userId, partly.id, link("https://www.strava.com/activities/40", 5), duringRun);
    await submitProof(db, done.userId, done.id, link("https://www.strava.com/activities/41", 5), duringRun);

    await run(ist("2027-05-08", "08:30:00"), false); // the email service is down
    expect(subjects(quiet.email)).toEqual([]);
    await run(ist("2027-05-08", "09:00:00"));
    await run(ist("2027-05-08", "10:00:00"));
    await run(ist("2027-05-13", "08:30:00"));
    await run(ist("2027-05-15", "08:30:00"));
    expect(subjects(quiet.email)).toEqual([expect.stringMatching(/^7 days left/), expect.stringMatching(/^2 days left/), expect.stringMatching(/^Today is the last day/)]);
    expect(subjects(partly.email)).toHaveLength(3); // 5 of 21 km is not enough
    expect(subjects(done.email)).toEqual([]); // waiting for our review, not for the runner

    await run(ist("2027-05-16", "08:30:00"));
    expect(await statusOf(quiet.id)).toBe("expired");
    expect(await statusOf(done.id)).toBe("proof_submitted"); // still ours to answer
    expect(subjects(quiet.email).at(-1)).toMatch(/^Your run has closed/);
  });

  test("tells people when the event they wait for opens, once", async () => {
    const [east] = await db.select().from(schema.events).where(eq(schema.events.slug, "east"));
    await db.insert(schema.notifyRequests).values([
      { email: "waiting@example.com", eventId: east.id, kind: "event_opens" },
      { email: "regions@example.com", kind: "new_region" },
    ]);
    await run(ist("2027-06-09", "08:30:00"));
    expect(subjects("waiting@example.com")).toEqual([]);
    await run(ist("2027-06-10", "08:30:00"));
    await run(ist("2027-06-11", "08:30:00"));
    expect(subjects("waiting@example.com")).toEqual([`It’s open: ${east.title}`]);
    expect(subjects("regions@example.com")).toEqual([`It’s open: ${east.title}`]);
  });
});
