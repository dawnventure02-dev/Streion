/**
 * Orders and payments. Every function takes the database, so the tests run them on PGlite.
 *
 * A checkout creates an order (and, for a run, a pending registration). Only a captured payment, reported
 * by the signed Razorpay webhook, turns it into a registration, a pass or a board. Handling the same
 * webhook twice changes nothing.
 */
import { and, count, eq, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { financialYear, invoiceNumber, type AddressInput, type CheckoutDetails } from "@/lib/checkout-rules";
import { eventStatus, istDate, proofDeadline, registrationStartDate } from "@/lib/event-status";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/lib/legal";
import { passCovers, passSale, type PassKind } from "@/lib/passes";
import type { RegistrationChoice } from "@/lib/registration";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Reader = Db | Tx;
type Product = typeof schema.products.$inferSelect;
export type OrderLine = { product: Product; unitPricePaise: number };

/** Someone who opened checkout this recently still holds their Founders Pass place. */
const HOLD_MINUTES = 30;

export class CheckoutError extends Error {}

/* ---------------------------------------------------------------- what is being bought */

export async function loadCheckoutEvent(db: Reader, slug: string) {
  const [row] = await db
    .select({ event: schema.events, region: schema.regions })
    .from(schema.events)
    .leftJoin(schema.regions, eq(schema.events.regionId, schema.regions.id))
    .where(and(eq(schema.events.slug, slug), eq(schema.events.isPublished, true)));
  if (!row) return null;
  const products = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.eventId, row.event.id), eq(schema.products.isActive, true)));
  return {
    ...row,
    entry: products.find((p) => p.kind === "entry") ?? null,
    tshirt: products.find((p) => p.kind === "addon_tshirt") ?? null,
  };
}
export type CheckoutEvent = NonNullable<Awaited<ReturnType<typeof loadCheckoutEvent>>>;

export async function loadProduct(db: Reader, kind: "board" | PassKind): Promise<Product | null> {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.kind, kind), eq(schema.products.isActive, true)));
  return product ?? null;
}

/** The runner's pass that can pay for this event's entry, or null. */
export async function coveringPass(db: Reader, userId: string, event: CheckoutEvent) {
  if (!event.region) return null;
  const passes = await db.select().from(schema.passes).where(eq(schema.passes.userId, userId));
  if (passes.length === 0) return null;
  const used = await db
    .select({ passId: schema.registrations.passId, regionSlug: schema.regions.slug, isCatchUp: schema.events.isCatchUp })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.registrations.eventId, schema.events.id))
    .innerJoin(schema.regions, eq(schema.events.regionId, schema.regions.id))
    .where(
      and(
        inArray(schema.registrations.passId, passes.map((p) => p.id)),
        ne(schema.registrations.status, "pending_payment"),
      ),
    );
  const medals = await db
    .select({ slug: schema.regions.slug })
    .from(schema.collectedMedals)
    .innerJoin(schema.regions, eq(schema.collectedMedals.regionId, schema.regions.id))
    .where(eq(schema.collectedMedals.userId, userId));
  const entry = { regionSlug: event.region.slug, isCatchUp: event.event.isCatchUp };
  return (
    passes.find((p) =>
      passCovers(p.kind as PassKind, entry, used.filter((u) => u.passId === p.id), medals.map((m) => m.slug)),
    ) ?? null
  );
}

/** Paid passes of this kind, plus checkouts opened in the last half hour. */
export async function passesTaken(db: Reader, kind: PassKind, now: Date): Promise<number> {
  const [paid] = await db.select({ n: count() }).from(schema.passes).where(eq(schema.passes.kind, kind));
  const [held] = await db
    .select({ n: count() })
    .from(schema.orders)
    .innerJoin(schema.orderItems, eq(schema.orderItems.orderId, schema.orders.id))
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(
      and(
        eq(schema.products.kind, kind),
        eq(schema.orders.status, "created"),
        gt(schema.orders.createdAt, new Date(now.getTime() - HOLD_MINUTES * 60_000)),
      ),
    );
  return paid.n + held.n;
}

/* ---------------------------------------------------------------- creating orders */

export async function saveDefaultAddress(tx: Reader, userId: string, address: AddressInput) {
  const [existing] = await tx
    .select({ id: schema.addresses.id })
    .from(schema.addresses)
    .where(and(eq(schema.addresses.userId, userId), eq(schema.addresses.isDefault, true)));
  if (existing) await tx.update(schema.addresses).set({ ...address, line2: null }).where(eq(schema.addresses.id, existing.id));
  else await tx.insert(schema.addresses).values({ ...address, userId, isDefault: true });
}

async function insertOrder(tx: Tx, userId: string, registrationId: string | null, lines: OrderLine[]) {
  const totalPaise = lines.reduce((sum, l) => sum + l.unitPricePaise, 0);
  const [order] = await tx.insert(schema.orders).values({ userId, registrationId, totalPaise }).returning();
  await tx.insert(schema.orderItems).values(
    lines.map((l) => ({ orderId: order.id, productId: l.product.id, unitPricePaise: l.unitPricePaise, gstRate: l.product.gstRate })),
  );
  return order;
}

export type NewOrder = { orderId: string; totalPaise: number };

/** A run: the price is read here, inside the transaction, never taken from the browser. */
export async function createRunOrder(
  db: Db,
  input: { userId: string; slug: string; choice: RegistrationChoice; details: CheckoutDetails; now: Date },
): Promise<NewOrder> {
  return db.transaction(async (tx) => {
    const found = await loadCheckoutEvent(tx, input.slug);
    if (!found?.entry) throw new CheckoutError("This run isn’t open for registration.");
    if (eventStatus(found.event, input.now) !== "open") throw new CheckoutError("Registrations for this run are closed.");
    const pass = await coveringPass(tx, input.userId, found);
    const lines: OrderLine[] = [{ product: found.entry, unitPricePaise: pass ? 0 : found.entry.pricePaise }];
    if (input.choice.tshirt && found.tshirt) lines.push({ product: found.tshirt, unitPricePaise: found.tshirt.pricePaise });

    await saveDefaultAddress(tx, input.userId, input.details.address);
    const [registration] = await tx
      .insert(schema.registrations)
      .values({
        userId: input.userId,
        eventId: found.event.id,
        passId: pass?.id ?? null,
        distanceKm: input.choice.distanceKm,
        activity: input.choice.activity as "run" | "walk" | "cycle",
        bibName: input.details.bibName,
        tshirtSize: input.details.tshirtSize,
        termsVersionAccepted: TERMS_VERSION,
        privacyVersionAccepted: PRIVACY_VERSION,
      })
      .returning({ id: schema.registrations.id });
    const order = await insertOrder(tx, input.userId, registration.id, lines);
    if (order.totalPaise === 0) await settleOrder(tx, order, input.now); // a pass covers it: nothing to pay
    return { orderId: order.id, totalPaise: order.totalPaise };
  });
}

export async function createPassOrder(
  db: Db,
  input: { userId: string; kind: PassKind; address: AddressInput; now: Date },
): Promise<NewOrder> {
  return db.transaction(async (tx) => {
    // Locking the product makes two people after the last Founders Pass take turns.
    const [product] = await tx.select().from(schema.products).where(eq(schema.products.kind, input.kind)).for("update");
    if (!product?.isActive) throw new CheckoutError("This pass isn’t on sale.");
    const sale = passSale(input.kind, input.now, await passesTaken(tx, input.kind, input.now));
    if (sale === "sold_out") throw new CheckoutError("All the Founders Passes are taken.");
    if (sale !== "on_sale") throw new CheckoutError("This pass isn’t on sale.");
    const owned = await tx.select({ id: schema.passes.id }).from(schema.passes).where(eq(schema.passes.userId, input.userId));
    if (owned.length) throw new CheckoutError("You already have a season pass.");
    await saveDefaultAddress(tx, input.userId, input.address);
    const order = await insertOrder(tx, input.userId, null, [{ product, unitPricePaise: product.pricePaise }]);
    return { orderId: order.id, totalPaise: order.totalPaise };
  });
}

/** The display board, for runners with all eight medals. One each. */
export async function createBoardOrder(db: Db, input: { userId: string; address: AddressInput }): Promise<NewOrder> {
  return db.transaction(async (tx) => {
    const product = await loadProduct(tx, "board");
    if (!product) throw new CheckoutError("The board isn’t on sale yet.");
    const [{ n }] = await tx.select({ n: count() }).from(schema.collectedMedals).where(eq(schema.collectedMedals.userId, input.userId));
    if (n < 8) throw new CheckoutError("The board unlocks when you have all eight medals.");
    if (await hasBoard(tx, input.userId)) throw new CheckoutError("You already have your board.");
    await saveDefaultAddress(tx, input.userId, input.address);
    const order = await insertOrder(tx, input.userId, null, [{ product, unitPricePaise: product.pricePaise }]);
    return { orderId: order.id, totalPaise: order.totalPaise };
  });
}

export async function hasBoard(db: Reader, userId: string): Promise<boolean> {
  const rows = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .innerJoin(schema.orderItems, eq(schema.orderItems.orderId, schema.orders.id))
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(and(eq(schema.orders.userId, userId), eq(schema.orders.status, "paid"), eq(schema.products.kind, "board")));
  return rows.length > 0;
}

/* ---------------------------------------------------------------- payments */

export type PaymentEvent = {
  kind: "authorized" | "captured" | "failed";
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  /** Payment method and similar. Never the payer's contact details or UPI id. */
  details: Record<string, unknown>;
};

export type PaymentOutcome =
  | { result: "settled"; orderId: string }
  | { result: "failed"; orderId: string }
  | { result: "unknown_order" | "duplicate" | "recorded" | "amount_mismatch" | "paid_twice" };

/** Apply one webhook event. Safe to call again with the same event, and with events out of order. */
export async function applyPaymentEvent(db: Db, event: PaymentEvent, now: Date): Promise<PaymentOutcome> {
  return db.transaction(async (tx): Promise<PaymentOutcome> => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.razorpayOrderId, event.razorpayOrderId)).for("update");
    if (!order) return { result: "unknown_order" };

    const [seen] = await tx.select().from(schema.payments).where(eq(schema.payments.razorpayPaymentId, event.razorpayPaymentId));
    if (seen && (seen.status === event.kind || seen.status === "captured")) return { result: "duplicate" };
    const values = { status: event.kind, amountPaise: event.amountPaise, rawWebhook: event.details };
    if (seen) await tx.update(schema.payments).set(values).where(eq(schema.payments.id, seen.id));
    else {
      await tx.insert(schema.payments).values({
        ...values,
        orderId: order.id,
        razorpayOrderId: event.razorpayOrderId,
        razorpayPaymentId: event.razorpayPaymentId,
      });
    }

    if (event.kind === "authorized") return { result: "recorded" };
    if (event.kind === "failed") {
      if (order.status !== "created") return { result: "recorded" };
      await tx.update(schema.orders).set({ status: "failed" }).where(eq(schema.orders.id, order.id));
      return { result: "failed", orderId: order.id };
    }

    // Captured. Two cases need a person: the team sorts them out in the Razorpay dashboard.
    const flag = (action: string) =>
      tx.insert(schema.auditLog).values({ action, entity: "order", entityId: order.id, details: { razorpayPaymentId: event.razorpayPaymentId, amountPaise: event.amountPaise } });
    if (event.amountPaise !== order.totalPaise) {
      await flag("payment_amount_mismatch");
      return { result: "amount_mismatch" };
    }
    if (order.status === "paid") {
      await flag("payment_captured_twice");
      return { result: "paid_twice" };
    }
    await settleOrder(tx, order, now);
    return { result: "settled", orderId: order.id };
  });
}

/** The order is paid: number the invoice and give the runner what they bought. */
async function settleOrder(tx: Tx, order: typeof schema.orders.$inferSelect, now: Date) {
  await tx.update(schema.orders).set({ status: "paid" }).where(eq(schema.orders.id, order.id));
  if (order.totalPaise > 0) await issueInvoice(tx, order, now);

  if (order.registrationId) {
    await confirmRegistration(tx, order.registrationId, now);
    return;
  }
  const [item] = await tx
    .select({ kind: schema.products.kind, productId: schema.products.id })
    .from(schema.orderItems)
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(eq(schema.orderItems.orderId, order.id));
  if (item?.kind === "founders_pass" || item?.kind === "series_pass") {
    await tx.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.id, item.productId)).for("update");
    const [{ last }] = await tx
      .select({ last: sql<number>`coalesce(max(${schema.passes.number}), 0)::int` })
      .from(schema.passes)
      .where(eq(schema.passes.kind, item.kind));
    await tx.insert(schema.passes).values({ userId: order.userId, kind: item.kind, number: last + 1, orderId: order.id });
  }
  if (item?.kind === "board" && order.userId) {
    await tx.insert(schema.shipments).values({ orderId: order.id, address: await addressSnapshot(tx, order.userId) });
  }
}

async function confirmRegistration(tx: Tx, registrationId: string, now: Date) {
  const [row] = await tx
    .select({ registration: schema.registrations, event: schema.events })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .where(eq(schema.registrations.id, registrationId));
  if (!row || row.registration.status !== "pending_payment") return;
  // One bib at a time per event, so numbers never repeat.
  await tx.select({ id: schema.events.id }).from(schema.events).where(eq(schema.events.id, row.event.id)).for("update");

  if (row.registration.passId) {
    const [clash] = await tx
      .select({ id: schema.registrations.id })
      .from(schema.registrations)
      .where(
        and(
          eq(schema.registrations.passId, row.registration.passId),
          eq(schema.registrations.eventId, row.event.id),
          ne(schema.registrations.status, "pending_payment"),
        ),
      );
    if (clash) {
      await tx.insert(schema.auditLog).values({ action: "pass_used_twice", entity: "registration", entityId: registrationId });
      return;
    }
  }

  const [{ n }] = await tx
    .select({ n: count() })
    .from(schema.registrations)
    .where(and(eq(schema.registrations.eventId, row.event.id), isNotNull(schema.registrations.bibNumber)));
  const startDate = registrationStartDate(now, row.event);
  await tx
    .update(schema.registrations)
    .set({
      status: "registered",
      startDate,
      proofDeadline: proofDeadline(startDate, row.event),
      bibNumber: String(n + 1).padStart(4, "0"),
    })
    .where(eq(schema.registrations.id, registrationId));
}

/** Numbers run in order within each financial year, in the same transaction as the invoice. */
async function issueInvoice(tx: Tx, order: { id: string; userId: string | null }, now: Date) {
  const address = order.userId ? await addressSnapshot(tx, order.userId) : null;
  const year = financialYear(istDate(now));
  const [{ lastNumber }] = await tx
    .insert(schema.invoiceCounters)
    .values({ financialYear: year, lastNumber: 1 })
    .onConflictDoUpdate({ target: schema.invoiceCounters.financialYear, set: { lastNumber: sql`${schema.invoiceCounters.lastNumber} + 1` } })
    .returning({ lastNumber: schema.invoiceCounters.lastNumber });
  await tx.insert(schema.invoices).values({
    orderId: order.id,
    invoiceNumber: invoiceNumber(year, lastNumber),
    buyer: address && { name: address.recipientName, state: address.state },
    issuedAt: now,
  });
}

/** The address as it is now, copied into a shipment so later edits don't change it. */
export async function addressSnapshot(tx: Reader, userId: string): Promise<AddressInput> {
  const [a] = await tx
    .select()
    .from(schema.addresses)
    .where(and(eq(schema.addresses.userId, userId), eq(schema.addresses.isDefault, true)));
  if (!a) throw new Error(`No delivery address for user ${userId}`);
  return { recipientName: a.recipientName, phone: a.phone, line1: a.line1, landmark: a.landmark, city: a.city, state: a.state, pincode: a.pincode };
}

/* ---------------------------------------------------------------- reading an order back */

/** One order with everything the result pages, emails and receipts need. The caller checks ownership. */
export async function loadOrder(db: Reader, orderId: string) {
  const [row] = await db
    .select({ order: schema.orders, registration: schema.registrations, event: schema.events, region: schema.regions, invoice: schema.invoices, pass: schema.passes })
    .from(schema.orders)
    .leftJoin(schema.registrations, eq(schema.registrations.id, schema.orders.registrationId))
    .leftJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .leftJoin(schema.regions, eq(schema.regions.id, schema.events.regionId))
    .leftJoin(schema.invoices, eq(schema.invoices.orderId, schema.orders.id))
    .leftJoin(schema.passes, eq(schema.passes.orderId, schema.orders.id))
    .where(eq(schema.orders.id, orderId));
  if (!row) return null;
  const items = await db
    .select({ kind: schema.products.kind, name: schema.products.name, unitPricePaise: schema.orderItems.unitPricePaise, gstRate: schema.orderItems.gstRate, quantity: schema.orderItems.quantity })
    .from(schema.orderItems)
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(eq(schema.orderItems.orderId, orderId));
  return { ...row, items };
}
export type LoadedOrder = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;
