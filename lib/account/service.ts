/** "Download my data" and "Delete my account" (DPDP Act). Takes the database, so the tests run it on PGlite. */
import { eq, inArray, or } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";

/** Everything stored about one runner, and the names of their files. */
export async function collectAccountData(db: Db, userId: string, email: string) {
  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  const addresses = await db.select().from(schema.addresses).where(eq(schema.addresses.userId, userId));
  const registrations = await db.select().from(schema.registrations).where(eq(schema.registrations.userId, userId));
  const orders = await db.select().from(schema.orders).where(eq(schema.orders.userId, userId));
  const passes = await db.select().from(schema.passes).where(eq(schema.passes.userId, userId));
  const medals = await db.select().from(schema.collectedMedals).where(eq(schema.collectedMedals.userId, userId));
  const reviews = await db.select().from(schema.reviews).where(eq(schema.reviews.userId, userId));
  const photos = await db.select().from(schema.galleryPhotos).where(eq(schema.galleryPhotos.userId, userId));
  const reminders = await db.select().from(schema.notifyRequests).where(or(eq(schema.notifyRequests.userId, userId), eq(schema.notifyRequests.email, email)));
  const registrationIds = registrations.map((r) => r.id);
  const orderIds = orders.map((o) => o.id);
  const proofs = registrationIds.length ? await db.select().from(schema.proofs).where(inArray(schema.proofs.registrationId, registrationIds)) : [];
  const items = orderIds.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, orderIds)) : [];
  const payments = orderIds.length ? await db.select().from(schema.payments).where(inArray(schema.payments.orderId, orderIds)) : [];
  const invoices = orderIds.length ? await db.select().from(schema.invoices).where(inArray(schema.invoices.orderId, orderIds)) : [];
  const shipments =
    registrationIds.length || orderIds.length
      ? await db
          .select()
          .from(schema.shipments)
          .where(or(registrationIds.length ? inArray(schema.shipments.registrationId, registrationIds) : undefined, orderIds.length ? inArray(schema.shipments.orderId, orderIds) : undefined))
      : [];
  // Photos are in public storage only while they are approved (lib/storage).
  const shared = [...photos.map((p) => ({ path: p.filePath, isPublic: p.status === "approved" })), ...reviews.map((r) => ({ path: r.photoUrl, isPublic: r.status === "approved" }))];
  return {
    data: { email, profile, addresses, registrations, proofs, medals, shipments, passes, orders, items, payments, invoices, reviews, photos, reminders },
    files: {
      proofs: [...proofs.map((p) => p.filePath), ...shipments.map((s) => s.damagePhotoPath), ...shared.filter((s) => !s.isPublic).map((s) => s.path)].filter((p): p is string => Boolean(p) && p !== "deleted"),
      gallery: shared.filter((s) => s.isPublic).map((s) => s.path).filter((p): p is string => Boolean(p)),
    },
  };
}

/**
 * Remove personal data that the database's delete rules don't reach. Payment and invoice records stay,
 * as tax law requires, and so does the address of a parcel on its way (the daily job clears it after delivery).
 * The caller then deletes the auth user, which removes the profile, addresses, medals, reviews and photos.
 */
export async function erasePersonalData(db: Db, userId: string, email: string): Promise<{ proofs: string[]; gallery: string[] }> {
  const { data, files } = await collectAccountData(db, userId, email);
  await db.transaction(async (tx) => {
    const ids = data.registrations.map((r) => r.id);
    if (ids.length) {
      await tx.delete(schema.proofs).where(inArray(schema.proofs.registrationId, ids));
      await tx.update(schema.registrations).set({ bibName: null }).where(inArray(schema.registrations.id, ids));
      await tx.delete(schema.certificates).where(inArray(schema.certificates.registrationId, ids));
    }
    if (data.shipments.length) {
      await tx.update(schema.shipments).set({ damageNote: null, damagePhotoPath: null }).where(inArray(schema.shipments.id, data.shipments.map((s) => s.id)));
    }
    await tx.delete(schema.notifyRequests).where(eq(schema.notifyRequests.email, email));
    await tx.delete(schema.contactMessages).where(eq(schema.contactMessages.email, email));
  });
  return files;
}
