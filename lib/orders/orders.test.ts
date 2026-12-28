// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { ist } from "@/db/seed-data";
import type { CheckoutDetails } from "@/lib/checkout-rules";
import { applyPaymentEvent, createBoardOrder, createPassOrder, createRunOrder, loadOrder, type PaymentEvent } from "./orders";

let client: PGlite;
let db: Db;
let serial = 0;

const now = ist("2027-04-10", "12:00:00"); // the Konkan run is open
const details: CheckoutDetails = {
  address: { recipientName: "Aarav Sharma", phone: "+919876543210", line1: "Flat 12", landmark: null, city: "Mumbai", state: "Maharashtra", pincode: "400052" },
  bibName: "AARAV",
  tshirtSize: null,
};
const choice = { distanceKm: 21, activity: "run", tshirt: false };

async function newRunner() {
  const id = `00000000-0000-4000-8000-${String(++serial).padStart(12, "0")}`;
  await client.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `runner${serial}@example.com`]);
  await db.insert(schema.profiles).values({ userId: id, fullName: "Aarav Sharma" });
  return id;
}

/** What the server does after creating an order at Razorpay. */
async function withRazorpay(orderId: string) {
  await db.update(schema.orders).set({ razorpayOrderId: `rzp_${orderId}` }).where(eq(schema.orders.id, orderId));
  return (kind: PaymentEvent["kind"], amountPaise: number, payment = `pay_${orderId}`): PaymentEvent => ({
    kind, amountPaise, razorpayOrderId: `rzp_${orderId}`, razorpayPaymentId: payment, details: { method: "upi" },
  });
}

const statusOf = async (orderId: string) => {
  const o = await loadOrder(db, orderId);
  return { order: o?.order.status, registration: o?.registration?.status };
};

beforeAll(async () => {
  ({ client, db } = await createLocalDb());
}, 60_000);
afterAll(() => client?.close());

describe("a paid run", () => {
  test("becomes a registration once the payment is captured, and only once", async () => {
    const userId = await newRunner();
    const { orderId, totalPaise } = await createRunOrder(db, { userId, slug: "west", choice, details, now });
    expect(totalPaise).toBe(59_900);
    expect(await statusOf(orderId)).toEqual({ order: "created", registration: "pending_payment" });

    const event = await withRazorpay(orderId);
    expect(await applyPaymentEvent(db, event("captured", 59_900), now)).toEqual({ result: "settled", orderId });
    expect(await applyPaymentEvent(db, event("captured", 59_900), now)).toEqual({ result: "duplicate" });
    expect(await applyPaymentEvent(db, event("authorized", 59_900), now)).toEqual({ result: "duplicate" }); // late event

    const loaded = await loadOrder(db, orderId);
    expect(loaded?.registration).toMatchObject({ status: "registered", startDate: "2027-04-29", bibNumber: "0001" });
    expect(loaded?.registration?.proofDeadline).toEqual(new Date("2027-05-15T23:59:59.999+05:30")); // a week after the window
    expect(loaded?.invoice?.invoiceNumber).toBe("STR/27-28/00001");
  });

  test("a failed payment can be retried on the same order", async () => {
    const { orderId } = await createRunOrder(db, { userId: await newRunner(), slug: "west", choice, details, now });
    const event = await withRazorpay(orderId);
    expect(await applyPaymentEvent(db, event("failed", 59_900, "pay_1"), now)).toEqual({ result: "failed", orderId });
    expect(await statusOf(orderId)).toEqual({ order: "failed", registration: "pending_payment" });
    expect(await applyPaymentEvent(db, event("captured", 59_900, "pay_2"), now)).toEqual({ result: "settled", orderId });
    // The failure of an older attempt can arrive after the success.
    expect(await applyPaymentEvent(db, event("failed", 59_900, "pay_3"), now)).toEqual({ result: "recorded" });
    expect(await statusOf(orderId)).toEqual({ order: "paid", registration: "registered" });
  });

  test("a wrong amount never registers anyone, and a second capture is flagged", async () => {
    const { orderId } = await createRunOrder(db, { userId: await newRunner(), slug: "west", choice, details, now });
    const event = await withRazorpay(orderId);
    expect(await applyPaymentEvent(db, event("captured", 100, "pay_small"), now)).toEqual({ result: "amount_mismatch" });
    expect(await statusOf(orderId)).toEqual({ order: "created", registration: "pending_payment" });
    await applyPaymentEvent(db, event("captured", 59_900, "pay_right"), now);
    expect(await applyPaymentEvent(db, event("captured", 59_900, "pay_again"), now)).toEqual({ result: "paid_twice" });
    const flags = await db.select().from(schema.auditLog).where(eq(schema.auditLog.entityId, orderId));
    expect(flags.map((f) => f.action).sort()).toEqual(["payment_amount_mismatch", "payment_captured_twice"]);
  });

  test("a closed run cannot be ordered", async () => {
    const userId = await newRunner();
    await expect(createRunOrder(db, { userId, slug: "west", choice, details, now: ist("2027-04-29") })).rejects.toThrow(/closed/);
    await expect(createRunOrder(db, { userId, slug: "west-catch-up", choice, details, now })).rejects.toThrow(/open/);
  });
});

describe("passes", () => {
  test("a Founders Pass pays the entry of each region once", async () => {
    const userId = await newRunner();
    const { orderId } = await createPassOrder(db, { userId, kind: "founders_pass", address: details.address, now: ist("2027-02-01") });
    const event = await withRazorpay(orderId);
    await applyPaymentEvent(db, event("captured", 431_300), ist("2027-02-01"));
    expect((await loadOrder(db, orderId))?.pass).toMatchObject({ kind: "founders_pass", number: 1, userId });

    const first = await createRunOrder(db, { userId, slug: "west", choice, details, now });
    expect(first.totalPaise).toBe(0);
    expect(await statusOf(first.orderId)).toEqual({ order: "paid", registration: "registered" });
    expect((await loadOrder(db, first.orderId))?.invoice).toBeNull(); // nothing was paid

    // The same region again is a normal, paid entry. A t-shirt is always paid.
    expect((await createRunOrder(db, { userId, slug: "west", choice, details, now })).totalPaise).toBe(59_900);
    const east = await createRunOrder(db, { userId, slug: "east", choice: { ...choice, tshirt: true }, details: { ...details, tshirtSize: "M" }, now: ist("2027-06-12") });
    expect(east.totalPaise).toBe(39_900);
    await expect(createPassOrder(db, { userId, kind: "series_pass", address: details.address, now: ist("2027-03-01") })).rejects.toThrow(/already/);
  });

  test("are sold only while on sale", async () => {
    const userId = await newRunner();
    await expect(createPassOrder(db, { userId, kind: "founders_pass", address: details.address, now })).rejects.toThrow(/on sale/);
  });
});

test("the board needs all eight medals, and ships once paid", async () => {
  const userId = await newRunner();
  await expect(createBoardOrder(db, { userId, address: details.address })).rejects.toThrow(/eight/);
  const west = (await db.select().from(schema.events).where(eq(schema.events.slug, "west")))[0];
  for (const region of await db.select().from(schema.regions)) {
    const [r] = await db
      .insert(schema.registrations)
      .values({ userId, eventId: west.id, distanceKm: 5, activity: "run", status: "verified", termsVersionAccepted: "x", privacyVersionAccepted: "x" })
      .returning();
    await db.insert(schema.collectedMedals).values({ userId, regionId: region.id, registrationId: r.id });
  }
  const { orderId, totalPaise } = await createBoardOrder(db, { userId, address: details.address });
  const event = await withRazorpay(orderId);
  await applyPaymentEvent(db, event("captured", totalPaise), now);
  const shipments = await db.select().from(schema.shipments).where(and(eq(schema.shipments.orderId, orderId)));
  expect(shipments).toHaveLength(1);
  expect(shipments[0].address).toMatchObject({ city: "Mumbai" });
  await expect(createBoardOrder(db, { userId, address: details.address })).rejects.toThrow(/already/);
});
