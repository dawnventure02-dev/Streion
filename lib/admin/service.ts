/**
 * Every change the team can make. Each one runs in a transaction with its audit entry, so nothing
 * happens without a record of who did it. Takes the database, so the tests run it on PGlite.
 */
import { and, count, eq, inArray, ne } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { endOfIstDay, istDate } from "@/lib/event-status";
import type { Tx } from "@/lib/orders/orders";
import type { AnnouncementInput, EventInput, ExtraInput } from "./rules";

export class AdminError extends Error {}

async function audit(tx: Tx, actorId: string, action: string, entity: string, entityId: string | null, details?: Record<string, unknown>) {
  await tx.insert(schema.auditLog).values({ actorId, action, entity, entityId, details });
}
const one = <T>(rows: T[], message: string): T => {
  if (!rows[0]) throw new AdminError(message);
  return rows[0];
};

/* ---------------------------------------------------------------- registrations */

/** Give one runner more time. Also reopens a run that closed without proof. */
export async function extendDeadline(db: Db, actorId: string, registrationId: string, day: string, reason: string, now: Date) {
  await db.transaction(async (tx) => {
    const r = one(await tx.select().from(schema.registrations).where(eq(schema.registrations.id, registrationId)).for("update"), "This registration no longer exists.");
    if (!["registered", "proof_submitted", "expired"].includes(r.status) || !r.proofDeadline) throw new AdminError("Only a run that is waiting for proof can get more time.");
    const deadline = endOfIstDay(day);
    if (deadline <= r.proofDeadline || deadline <= now) throw new AdminError("Choose a date after today and after the current deadline.");
    const [{ n }] = await tx.select({ n: count() }).from(schema.proofs).where(eq(schema.proofs.registrationId, r.id));
    await tx
      .update(schema.registrations)
      .set({ proofDeadline: deadline, ...(r.status === "expired" ? { status: n > 0 ? ("proof_submitted" as const) : ("registered" as const) } : {}) })
      .where(eq(schema.registrations.id, r.id));
    // Its reminders were for the old date: let the daily job send them again.
    await tx.delete(schema.sentMessages).where(inArray(schema.sentMessages.key, [7, 2, 0].map((d) => `reminder-${d}:${r.id}`).concat(`expired:${r.id}`)));
    await audit(tx, actorId, "deadline_extended", "registration", r.id, { from: istDate(r.proofDeadline), to: day, reason });
  });
}

/* ---------------------------------------------------------------- shipments */

export type ShipmentStep = "packed" | "shipped" | "out_for_delivery" | "delivered";
const NEXT: Record<string, ShipmentStep[]> = {
  pending: ["packed"],
  packed: ["shipped"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
};

/** Move a parcel one step on. The registration follows, so the dashboard stepper agrees. */
export async function moveShipment(
  db: Db,
  actorId: string,
  shipmentId: string,
  to: ShipmentStep,
  now: Date,
  tracking?: { courier: string; awbNumber: string; trackingUrl: string | null },
) {
  return db.transaction(async (tx) => {
    const s = one(await tx.select().from(schema.shipments).where(eq(schema.shipments.id, shipmentId)).for("update"), "This shipment no longer exists.");
    if (!NEXT[s.status]?.includes(to)) throw new AdminError("Someone has already updated this shipment. Refresh the page.");
    if (to === "shipped" && !tracking) throw new AdminError("Enter the courier and tracking number.");
    await tx
      .update(schema.shipments)
      .set({
        status: to,
        ...(to === "packed" ? { packedAt: now } : {}),
        ...(to === "shipped" ? { shippedAt: now, ...tracking } : {}),
        ...(to === "delivered" ? { deliveredAt: now } : {}),
      })
      .where(eq(schema.shipments.id, s.id));
    if (s.registrationId && !s.replacesId && (to === "shipped" || to === "delivered")) {
      await tx.update(schema.registrations).set({ status: to }).where(eq(schema.registrations.id, s.registrationId));
    }
    await audit(tx, actorId, `shipment_${to}`, "shipment", s.id, tracking);
    return s;
  });
}

/** Send a second medal. The first parcel is marked damaged and keeps its history. */
export async function replaceShipment(db: Db, actorId: string, shipmentId: string) {
  await db.transaction(async (tx) => {
    const s = one(await tx.select().from(schema.shipments).where(eq(schema.shipments.id, shipmentId)).for("update"), "This shipment no longer exists.");
    if (s.status !== "delivered") throw new AdminError("Only a delivered parcel can be replaced.");
    await tx.update(schema.shipments).set({ status: "damaged" }).where(eq(schema.shipments.id, s.id));
    const [replacement] = await tx.insert(schema.shipments).values({ registrationId: s.registrationId, orderId: s.orderId, address: s.address, replacesId: s.id }).returning({ id: schema.shipments.id });
    await audit(tx, actorId, "shipment_replaced", "shipment", s.id, { replacementId: replacement.id });
  });
}

/* ---------------------------------------------------------------- events and prices */

export async function saveEvent(db: Db, actorId: string, eventId: string | null, input: EventInput): Promise<string> {
  return db.transaction(async (tx) => {
    const clash = await tx.select({ id: schema.events.id }).from(schema.events).where(and(eq(schema.events.slug, input.slug), eventId ? ne(schema.events.id, eventId) : undefined));
    if (clash.length) throw new AdminError("Another event already uses this web address.");
    let id = eventId;
    if (id) {
      const before = one(await tx.select().from(schema.events).where(eq(schema.events.id, id)), "This event no longer exists.");
      const [{ n }] = await tx.select({ n: count() }).from(schema.registrations).where(and(eq(schema.registrations.eventId, id), ne(schema.registrations.status, "pending_payment")));
      if (n > 0 && (before.slug !== input.slug || before.regionId !== input.regionId || before.type !== input.type)) {
        throw new AdminError("People have registered, so the web address, type and region can’t change any more.");
      }
      await tx.update(schema.events).set(input).where(eq(schema.events.id, id));
    } else {
      [{ id }] = await tx.insert(schema.events).values(input).returning({ id: schema.events.id });
    }
    await audit(tx, actorId, eventId ? "event_updated" : "event_created", "event", id, { title: input.title, isPublished: input.isPublished });
    return id;
  });
}

type ExtraKind = "postcard" | "question";

/** Add or change one postcard or question. Position is the order on the page. */
export async function saveExtra(db: Db, actorId: string, eventId: string, id: string | null, input: ExtraInput) {
  await db.transaction(async (tx) => {
    const table = input.kind === "postcard" ? schema.postcards : schema.eventFaq;
    const [clash] = await tx
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.eventId, eventId), eq(table.position, input.position), id ? ne(table.id, id) : undefined));
    if (clash) throw new AdminError(`Number ${input.position} is taken. Choose another.`);
    if (input.kind === "postcard") {
      const values = { position: input.position, place: input.place, state: input.state, story: input.story };
      if (id) await tx.update(schema.postcards).set(values).where(and(eq(schema.postcards.id, id), eq(schema.postcards.eventId, eventId)));
      else await tx.insert(schema.postcards).values({ ...values, eventId });
    } else {
      const values = { position: input.position, question: input.question, answer: input.answer };
      if (id) await tx.update(schema.eventFaq).set(values).where(and(eq(schema.eventFaq.id, id), eq(schema.eventFaq.eventId, eventId)));
      else await tx.insert(schema.eventFaq).values({ ...values, eventId });
    }
    await audit(tx, actorId, `${input.kind}_saved`, "event", eventId, { position: input.position });
  });
}

export async function deleteExtra(db: Db, actorId: string, eventId: string, kind: ExtraKind, id: string) {
  await db.transaction(async (tx) => {
    const table = kind === "postcard" ? schema.postcards : schema.eventFaq;
    const [gone] = await tx.delete(table).where(and(eq(table.id, id), eq(table.eventId, eventId))).returning();
    if (gone) await audit(tx, actorId, `${kind}_deleted`, "event", eventId, gone);
  });
}

type PriceTarget = { eventId: string; kind: "entry" | "addon_tshirt" } | { eventId: null; kind: "board" | "founders_pass" | "series_pass" };

/** Orders keep the price they were made at, so this only affects new checkouts. */
export async function savePrice(db: Db, actorId: string, target: PriceTarget, pricePaise: number, isActive: boolean) {
  await db.transaction(async (tx) => {
    const { products } = schema;
    const rows = await tx.select().from(products).where(eq(products.kind, target.kind));
    const existing = rows.find((p) => p.eventId === target.eventId);
    if (existing) await tx.update(products).set({ pricePaise, isActive }).where(eq(products.id, existing.id));
    else {
      if (!target.eventId) throw new AdminError("This product isn’t set up yet.");
      const event = one(await tx.select().from(schema.events).where(eq(schema.events.id, target.eventId)), "This event no longer exists.");
      const name = target.kind === "entry" ? `${event.title}: entry` : `${event.title}: t-shirt`;
      await tx.insert(products).values({ eventId: target.eventId, kind: target.kind, name, pricePaise, gstRate: rows[0]?.gstRate ?? "18.00", isActive });
    }
    await audit(tx, actorId, "price_changed", "product", existing?.id ?? null, { ...target, from: existing?.pricePaise ?? null, to: pricePaise, isActive });
  });
}

/* ---------------------------------------------------------------- promotions */

export async function saveAnnouncement(db: Db, actorId: string, input: AnnouncementInput) {
  await db.transaction(async (tx) => {
    const [row] = await tx.insert(schema.announcements).values(input).returning({ id: schema.announcements.id });
    await audit(tx, actorId, "announcement_added", "announcement", row.id, { text: input.text });
  });
}

export async function deleteAnnouncement(db: Db, actorId: string, id: string) {
  await db.transaction(async (tx) => {
    const [gone] = await tx.delete(schema.announcements).where(eq(schema.announcements.id, id)).returning();
    if (gone) await audit(tx, actorId, "announcement_deleted", "announcement", id, { text: gone.text });
  });
}

/** One featured event at a time; null lets the site choose. */
export async function setFeatured(db: Db, actorId: string, eventId: string | null) {
  await db.transaction(async (tx) => {
    await tx.update(schema.events).set({ isFeatured: false }).where(eq(schema.events.isFeatured, true));
    if (eventId) one(await tx.update(schema.events).set({ isFeatured: true }).where(eq(schema.events.id, eventId)).returning({ id: schema.events.id }), "This event no longer exists.");
    await audit(tx, actorId, "featured_changed", "event", eventId);
  });
}

/* ---------------------------------------------------------------- moderation, users, settings */

/** `moveFile` puts the picture in public or private storage. If it fails, the decision is undone. */
export async function moderate(db: Db, actorId: string, kind: "review" | "photo", id: string, status: "approved" | "hidden", moveFile?: (path: string) => Promise<void>) {
  await db.transaction(async (tx) => {
    const { reviews, galleryPhotos } = schema;
    const rows =
      kind === "review"
        ? await tx.update(reviews).set({ status }).where(eq(reviews.id, id)).returning({ path: reviews.photoUrl })
        : await tx.update(galleryPhotos).set({ status }).where(eq(galleryPhotos.id, id)).returning({ path: galleryPhotos.filePath });
    const { path } = one(rows, "This was deleted by its author.");
    if (path && moveFile) await moveFile(path);
    await audit(tx, actorId, `${kind}_${status}`, kind, id);
  });
}

export type Role = "runner" | "reviewer" | "admin";
export async function setRole(db: Db, actorId: string | null, userId: string, role: Role) {
  if (actorId === userId) throw new AdminError("You can’t change your own role. Ask another admin.");
  await db.transaction(async (tx) => {
    one(await tx.update(schema.profiles).set({ role }).where(eq(schema.profiles.userId, userId)).returning({ id: schema.profiles.id }), "This account has no profile.");
    await tx.insert(schema.auditLog).values({ actorId, action: "role_changed", entity: "user", entityId: userId, details: { role } });
  });
}

export async function setProofDomains(db: Db, actorId: string, domains: string[]) {
  await db.transaction(async (tx) => {
    await tx.delete(schema.allowedProofDomains);
    await tx.insert(schema.allowedProofDomains).values(domains.map((domain) => ({ domain })));
    await audit(tx, actorId, "proof_domains_changed", "settings", null, { domains });
  });
}

export async function logAction(db: Db, actorId: string, action: string, entity: string) {
  await db.insert(schema.auditLog).values({ actorId, action, entity });
}
