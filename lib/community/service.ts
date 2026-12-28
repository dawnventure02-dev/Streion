/** Reviews and gallery photos. Takes the database, so the tests run it on PGlite. */
import { and, desc, eq, inArray } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { FINISHED } from "@/lib/dashboard/rules";
import { publicName, type PhotoInput, type ReviewInput } from "./rules";

const { reviews, galleryPhotos, registrations, events, regions, profiles } = schema;
export const MAX_WAITING_PHOTOS = 10;

/** One review per finished registration, by its runner. Returns false if this runner can't review it. */
export async function submitReview(db: Db, userId: string, registrationId: string, input: ReviewInput, photoPath: string | null): Promise<boolean> {
  const [run] = await db
    .select({ id: registrations.id })
    .from(registrations)
    .where(and(eq(registrations.id, registrationId), eq(registrations.userId, userId), inArray(registrations.status, FINISHED as ("verified" | "shipped" | "delivered")[])));
  if (!run) return false;
  const saved = await db.insert(reviews).values({ ...input, userId, registrationId, photoUrl: photoPath }).onConflictDoNothing().returning({ id: reviews.id });
  return saved.length > 0;
}

/** Finishers only. Ticking the box on the form also turns on the profile's gallery setting. */
export async function submitPhoto(db: Db, userId: string, input: PhotoInput, filePath: string): Promise<"saved" | "not_finisher" | "too_many"> {
  const finished = await db
    .select({ eventId: registrations.eventId })
    .from(registrations)
    .where(and(eq(registrations.userId, userId), inArray(registrations.status, FINISHED as ("verified" | "shipped" | "delivered")[])));
  if (finished.length === 0) return "not_finisher";
  const waiting = await db.select({ id: galleryPhotos.id }).from(galleryPhotos).where(and(eq(galleryPhotos.userId, userId), eq(galleryPhotos.status, "pending")));
  if (waiting.length >= MAX_WAITING_PHOTOS) return "too_many";
  const eventId = finished.some((f) => f.eventId === input.eventId) ? input.eventId : null;
  await db.transaction(async (tx) => {
    await tx.insert(galleryPhotos).values({ category: input.category, caption: input.caption, eventId, filePath, userId, consent: true });
    await tx.update(profiles).set({ galleryConsent: true }).where(eq(profiles.userId, userId));
  });
  return "saved";
}

/** Runners can take down what they shared. Returns the file to delete, or null. */
export async function deleteShared(db: Db, userId: string, kind: "review" | "photo", id: string): Promise<string | null> {
  if (kind === "review") {
    const [row] = await db.delete(reviews).where(and(eq(reviews.id, id), eq(reviews.userId, userId))).returning({ path: reviews.photoUrl });
    return row?.path ?? null;
  }
  const [row] = await db.delete(galleryPhotos).where(and(eq(galleryPhotos.id, id), eq(galleryPhotos.userId, userId))).returning({ path: galleryPhotos.filePath });
  return row?.path ?? null;
}

export async function loadShared(db: Db, userId: string) {
  const [mine, photos] = await Promise.all([
    db.select().from(reviews).where(eq(reviews.userId, userId)),
    db.select().from(galleryPhotos).where(eq(galleryPhotos.userId, userId)).orderBy(desc(galleryPhotos.createdAt)),
  ]);
  return { reviews: mine, photos };
}

export async function approvedReviews(db: Db) {
  const rows = await db
    .select({ review: reviews, name: profiles.fullName, distanceKm: registrations.distanceKm, activity: registrations.activity, title: events.title, region: regions.name })
    .from(reviews)
    .innerJoin(profiles, eq(profiles.userId, reviews.userId))
    .innerJoin(registrations, eq(registrations.id, reviews.registrationId))
    .innerJoin(events, eq(events.id, registrations.eventId))
    .leftJoin(regions, eq(regions.id, events.regionId))
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt));
  return rows.map(({ review, name, ...r }) => ({
    id: review.id,
    stars: review.stars,
    text: review.text,
    city: review.city,
    photoPath: review.photoUrl,
    name: publicName(name),
    ...r,
  }));
}

/** Approved, and only while the runner's gallery setting is on. */
export async function approvedPhotos(db: Db) {
  const rows = await db
    .select({ photo: galleryPhotos, name: profiles.fullName, region: regions.name })
    .from(galleryPhotos)
    .innerJoin(profiles, eq(profiles.userId, galleryPhotos.userId))
    .leftJoin(events, eq(events.id, galleryPhotos.eventId))
    .leftJoin(regions, eq(regions.id, events.regionId))
    .where(and(eq(galleryPhotos.status, "approved"), eq(profiles.galleryConsent, true)))
    .orderBy(desc(galleryPhotos.createdAt));
  return rows.map(({ photo, name, region }) => ({ id: photo.id, category: photo.category, caption: photo.caption ?? "", filePath: photo.filePath, name: publicName(name), region }));
}
