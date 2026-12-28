// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { applyPaymentEvent, createRunOrder } from "@/lib/orders/orders";
import { collectAccountData, erasePersonalData } from "./service";

let client: PGlite;
let db: Db;
const USER = "00000000-0000-4000-a000-000000000001";
const OTHER = "00000000-0000-4000-a000-000000000002";

beforeAll(async () => {
  ({ client, db } = await createLocalDb());
}, 60_000);
afterAll(() => client?.close());

async function buyRun(userId: string, email: string) {
  await client.query(`insert into auth.users (id, email) values ($1, $2)`, [userId, email]);
  await db.insert(schema.profiles).values({ userId, fullName: "Aarav Sharma" });
  const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, "west"));
  const now = new Date(event.opensAt.getTime() + 3_600_000);
  const { orderId, totalPaise } = await createRunOrder(db, {
    userId, slug: "west", now, choice: { distanceKm: 5, activity: "run", tshirt: false },
    details: { bibName: "AARAV", tshirtSize: null, address: { recipientName: "Aarav Sharma", phone: "+919876543210", line1: "Flat 12", landmark: null, city: "Mumbai", state: "Maharashtra", pincode: "400052" } },
  });
  await db.update(schema.orders).set({ razorpayOrderId: `order_${userId}` }).where(eq(schema.orders.id, orderId));
  await applyPaymentEvent(db, { kind: "captured", razorpayOrderId: `order_${userId}`, razorpayPaymentId: `pay_${userId}`, amountPaise: totalPaise, details: {} }, now);
}

test("export holds only my data; deleting keeps the money records and nothing personal", async () => {
  await buyRun(USER, "me@example.com");
  await buyRun(OTHER, "other@example.com");
  const { data } = await collectAccountData(db, USER, "me@example.com");
  expect([data.registrations.length, data.orders.length, data.invoices.length, data.payments.length]).toEqual([1, 1, 1, 1]);
  await db.insert(schema.proofs).values({ registrationId: data.registrations[0].id, kind: "screenshot", filePath: `${USER}/a.jpg`, claimedDistanceKm: "5", activityDate: "2027-04-30" });

  expect(await erasePersonalData(db, USER, "me@example.com")).toEqual({ proofs: [`${USER}/a.jpg`], gallery: [] });
  await db.execute(sql`delete from auth.users where id = ${USER}`);

  const [registration] = await db.select().from(schema.registrations).where(eq(schema.registrations.id, data.registrations[0].id));
  expect(registration).toMatchObject({ userId: null, bibName: null, status: "registered" });
  expect(await db.select().from(schema.invoices).where(eq(schema.invoices.orderId, data.orders[0].id))).toHaveLength(1);
  expect(await db.select().from(schema.profiles).where(eq(schema.profiles.userId, USER))).toHaveLength(0);
  expect(await db.select().from(schema.addresses).where(eq(schema.addresses.userId, USER))).toHaveLength(0);
  expect((await collectAccountData(db, OTHER, "other@example.com")).data.registrations).toHaveLength(1);
});
