/** Everything the dashboard reads. Each query is limited to one runner's own rows. */
import { and, asc, desc, eq, inArray, ne, or } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import type { RunState } from "./rules";

export async function loadRuns(db: Db, userId: string) {
  const rows = await db
    .select({ registration: schema.registrations, event: schema.events, region: schema.regions })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .leftJoin(schema.regions, eq(schema.regions.id, schema.events.regionId))
    .where(and(eq(schema.registrations.userId, userId), ne(schema.registrations.status, "pending_payment")))
    .orderBy(desc(schema.registrations.createdAt));
  const ids = rows.map((r) => r.registration.id);
  const proofs = ids.length
    ? await db.select().from(schema.proofs).where(inArray(schema.proofs.registrationId, ids)).orderBy(desc(schema.proofs.createdAt))
    : [];
  return rows.map(({ registration, event, region }) => {
    const own = proofs.filter((p) => p.registrationId === registration.id);
    const state: RunState = {
      status: registration.status,
      distanceKm: registration.distanceKm,
      proofDeadline: registration.proofDeadline,
      verifiedAt: registration.verifiedAt,
      runWindowStart: event.runWindowStart,
      runWindowEnd: event.runWindowEnd,
      proofs: own.map((p) => ({ status: p.status, km: Number(p.claimedDistanceKm) })),
    };
    return { ...state, id: registration.id, registration, event, region, proofRows: own };
  });
}
export type Run = Awaited<ReturnType<typeof loadRuns>>[number];

/** Board numbers of the regions this runner has finished. */
export async function loadCollected(db: Db, userId: string): Promise<number[]> {
  const rows = await db
    .select({ number: schema.regions.number })
    .from(schema.collectedMedals)
    .innerJoin(schema.regions, eq(schema.regions.id, schema.collectedMedals.regionId))
    .where(eq(schema.collectedMedals.userId, userId));
  return rows.map((r) => r.number);
}

/** Parcels for this runner's medals and board, newest first. */
export async function loadShipments(db: Db, userId: string) {
  return db
    .select({ shipment: schema.shipments, registration: schema.registrations, event: schema.events, region: schema.regions })
    .from(schema.shipments)
    .leftJoin(schema.registrations, eq(schema.registrations.id, schema.shipments.registrationId))
    .leftJoin(schema.orders, eq(schema.orders.id, schema.shipments.orderId))
    .leftJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .leftJoin(schema.regions, eq(schema.regions.id, schema.events.regionId))
    .where(or(eq(schema.registrations.userId, userId), eq(schema.orders.userId, userId)))
    .orderBy(desc(schema.shipments.createdAt));
}
export type ShipmentRow = Awaited<ReturnType<typeof loadShipments>>[number];

/** Orders that were paid, or fully covered by a pass, with their receipt number. */
export async function loadOrders(db: Db, userId: string) {
  const orders = await db
    .select({ order: schema.orders, invoice: schema.invoices })
    .from(schema.orders)
    .leftJoin(schema.invoices, eq(schema.invoices.orderId, schema.orders.id))
    .where(and(eq(schema.orders.userId, userId), eq(schema.orders.status, "paid")))
    .orderBy(desc(schema.orders.createdAt));
  const items = orders.length
    ? await db
        .select({ orderId: schema.orderItems.orderId, name: schema.products.name })
        .from(schema.orderItems)
        .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
        .where(inArray(schema.orderItems.orderId, orders.map((o) => o.order.id)))
    : [];
  return orders.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.order.id).map((i) => i.name) }));
}

/** Postcard stories, only for events in `eventIds` (the caller passes runs that unlock them). */
export async function loadPostcards(db: Db, eventIds: string[]) {
  if (eventIds.length === 0) return [];
  return db.select().from(schema.postcards).where(inArray(schema.postcards.eventId, eventIds)).orderBy(asc(schema.postcards.position));
}
