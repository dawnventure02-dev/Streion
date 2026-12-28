import { eq, sql } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { moderate } from "@/lib/admin/service";
import { parsePhoto, parseReview, parseTeam, publicName, ratingSummary } from "./rules";
import { approvedPhotos, approvedReviews, deleteShared, submitPhoto, submitReview } from "./service";

const from = (values: Record<string, string>) => (name: string) => values[name] ?? "";

test("forms say what is wrong", () => {
  expect(parseReview(from({ stars: "6", text: "short" }))).toMatchObject({ ok: false, errors: { stars: expect.any(String), text: expect.any(String) } });
  expect(parseReview(from({ stars: "4", text: "A lovely run along the sea.", city: " Pune " }))).toEqual({ ok: true, value: { stars: 4, text: "A lovely run along the sea.", city: "Pune" } });
  expect(parsePhoto(from({ category: "medals", caption: "My medal" }))).toMatchObject({ ok: false, errors: { consent: expect.any(String) } });
  expect(parseTeam(from({ name: "A B", email: "a@b.in", organisation: "Club", groupSize: "1", phone: "12" }))).toMatchObject({ ok: false, errors: { phone: expect.any(String), groupSize: expect.any(String) } });
});

test("names are shortened and ratings averaged", () => {
  expect(publicName("Aarav Kumar Sharma")).toBe("Aarav S.");
  expect(publicName("Priya")).toBe("Priya");
  expect(ratingSummary([5, 5, 4])).toMatchObject({ count: 3, average: "4.7", shares: [{ stars: 5, percent: 67 }, { stars: 4, percent: 33 }, { percent: 0 }, { percent: 0 }, { percent: 0 }] });
  expect(ratingSummary([]).average).toBe("0.0");
});

let db: Db;
const runner = crypto.randomUUID();
const other = crypto.randomUUID();
let registrationId = "";
beforeAll(async () => {
  db = (await createLocalDb()).db as unknown as Db;
  await db.execute(sql`insert into auth.users (id, email) values (${runner}, 'r@example.com'), (${other}, 'o@example.com')`);
  for (const userId of [runner, other]) await db.insert(schema.profiles).values({ userId, fullName: "Aarav Sharma" }).onConflictDoNothing();
  const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, "west"));
  [{ id: registrationId }] = await db
    .insert(schema.registrations)
    .values({ userId: runner, eventId: event.id, distanceKm: 5, activity: "run", status: "registered", termsVersionAccepted: "t", privacyVersionAccepted: "p" } as typeof schema.registrations.$inferInsert)
    .returning({ id: schema.registrations.id });
});

test("only finishers can share, and only approved content is public", async () => {
  const review = { stars: 5, text: "Loved the medal and the postcards.", city: null };
  const photo = { category: "medals", caption: "My medal", eventId: null };
  expect(await submitReview(db, runner, registrationId, review, null)).toBe(false);
  expect(await submitPhoto(db, runner, photo, "a.jpg")).toBe("not_finisher");

  await db.update(schema.registrations).set({ status: "verified" }).where(eq(schema.registrations.id, registrationId));
  expect(await submitReview(db, other, registrationId, review, null)).toBe(false); // someone else's run
  expect(await submitReview(db, runner, registrationId, review, null)).toBe(true);
  expect(await submitReview(db, runner, registrationId, review, null)).toBe(false); // once per run
  expect(await submitPhoto(db, runner, photo, "a.jpg")).toBe("saved");
  expect(await approvedReviews(db)).toEqual([]);
  expect(await approvedPhotos(db)).toEqual([]);

  const [r] = await db.select().from(schema.reviews);
  const [p] = await db.select().from(schema.galleryPhotos);
  await moderate(db, other, "review", r.id, "approved");
  const moved: string[] = [];
  await moderate(db, other, "photo", p.id, "approved", async (path) => void moved.push(path));
  expect(moved).toEqual(["a.jpg"]);
  expect(await approvedReviews(db)).toMatchObject([{ name: "Aarav S.", stars: 5, region: "Konkan and Sahyadri", distanceKm: 5 }]);
  expect(await approvedPhotos(db)).toHaveLength(1);

  // If the file can't be moved, the photo stays as it was.
  await expect(moderate(db, other, "photo", p.id, "hidden", async () => Promise.reject(new Error("storage is down")))).rejects.toThrow();
  expect(await approvedPhotos(db)).toHaveLength(1);

  await db.update(schema.profiles).set({ galleryConsent: false }).where(eq(schema.profiles.userId, runner));
  expect(await approvedPhotos(db)).toEqual([]);
  expect(await deleteShared(db, other, "photo", p.id)).toBeNull();
  expect(await deleteShared(db, runner, "photo", p.id)).toBe("a.jpg");
});
