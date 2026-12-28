// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createLocalDb } from "@/db/local";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { ist } from "@/db/seed-data";
import { csvCell, parseAnnouncement, parseDomains, parseEvent, parseRupees } from "./rules";
import { extendDeadline, moveShipment, replaceShipment, saveEvent, savePrice, setFeatured, setRole } from "./service";

const get = (values: Record<string, string>) => (name: string) => values[name] ?? "";
const event = {
  slug: "diwali-run-2027", type: "festival", title: "Diwali Run", story: "Run between the lamps, five days before Diwali.", distances: "10, 5,5", "activity-run": "on",
  opens: "2027-10-01", closes: "2027-10-25", runFrom: "2027-10-10", runTo: "2027-10-30", proofDays: "30", isPublished: "on",
};

describe("admin forms", () => {
  test("an event needs sensible dates, distances and a web address", () => {
    const ok = parseEvent(get(event));
    expect(ok).toMatchObject({ ok: true, value: { distancesKm: [5, 10], activities: ["run"], regionId: null, opensAt: ist("2027-10-01") } });
    for (const wrong of [{ slug: "Diwali Run" }, { distances: "5.5" }, { closes: "2027-09-01" }, { runTo: "2027-10-20" }, { runFrom: "" }, { type: "region" }, { "activity-run": "" }]) {
      expect(parseEvent(get({ ...event, ...wrong })).ok, JSON.stringify(wrong)).toBe(false);
    }
  });
  test("prices, links and lists", () => {
    expect([parseRupees("599"), parseRupees("₹1,299.5"), parseRupees("0"), parseRupees("-5"), parseRupees("free")]).toEqual([59900, 129950, null, null, null]);
    const bar = { text: "Eastern Shores is open.", linkLabel: "See it", linkHref: "/events/east", from: "2027-06-10", to: "2027-06-20" };
    expect(parseAnnouncement(get(bar)).ok).toBe(true);
    for (const wrong of [{ linkHref: "https://evil.example" }, { linkHref: "//evil.example" }, { text: "Now only ₹599" }, { to: "2027-06-01" }]) expect(parseAnnouncement(get({ ...bar, ...wrong })).ok).toBe(false);
    expect(parseDomains("strava.com, Nike.com\nstrava.com")).toEqual({ ok: true, value: ["strava.com", "nike.com"] });
    expect(parseDomains("https://strava.com").ok).toBe(false);
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
  });
});

describe("admin changes", () => {
  let client: PGlite;
  let db: Db;
  const ADMIN = "00000000-0000-4000-b000-000000000001";
  const RUNNER = "00000000-0000-4000-b000-000000000002";
  const now = ist("2027-05-20", "10:00:00");
  const actions = async () => (await db.select().from(schema.auditLog)).map((a) => a.action);

  beforeAll(async () => {
    ({ client, db } = await createLocalDb());
    for (const [id, email] of [[ADMIN, "admin@example.com"], [RUNNER, "runner@example.com"]]) {
      await client.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email]);
      await db.insert(schema.profiles).values({ userId: id, fullName: "Someone" });
    }
  }, 60_000);
  afterAll(() => client?.close());

  async function registration(status: "expired" | "verified") {
    const [west] = await db.select().from(schema.events).where(eq(schema.events.slug, "west"));
    const [r] = await db.insert(schema.registrations).values({ userId: RUNNER, eventId: west.id, distanceKm: 5, activity: "run", status, proofDeadline: ist("2027-05-15", "23:59:59"), termsVersionAccepted: "x", privacyVersionAccepted: "x" }).returning();
    return r;
  }
  const load = async (id: string) => (await db.select().from(schema.registrations).where(eq(schema.registrations.id, id)))[0];

  test("more time reopens a closed run, and is logged with its reason", async () => {
    const r = await registration("expired");
    await expect(extendDeadline(db, ADMIN, r.id, "2027-05-10", "ill", now)).rejects.toThrow(/after today/);
    await extendDeadline(db, ADMIN, r.id, "2027-05-30", "Was in hospital", now);
    expect(await load(r.id)).toMatchObject({ status: "registered", proofDeadline: new Date(ist("2027-05-31").getTime() - 1) });
    const [entry] = await db.select().from(schema.auditLog).where(eq(schema.auditLog.action, "deadline_extended"));
    expect(entry).toMatchObject({ actorId: ADMIN, entityId: r.id, details: { reason: "Was in hospital", to: "2027-05-30" } });
  });

  test("a parcel moves one step at a time, and a damaged one is replaced", async () => {
    const r = await registration("verified");
    const [s] = await db.insert(schema.shipments).values({ registrationId: r.id, address: { city: "Mumbai" } }).returning();
    const tracking = { courier: "Delhivery", awbNumber: "123", trackingUrl: null };
    await expect(moveShipment(db, ADMIN, s.id, "shipped", now, tracking)).rejects.toThrow(/already updated/);
    await moveShipment(db, ADMIN, s.id, "packed", now);
    await expect(moveShipment(db, ADMIN, s.id, "shipped", now)).rejects.toThrow(/tracking number/);
    await moveShipment(db, ADMIN, s.id, "shipped", now, tracking);
    expect((await load(r.id)).status).toBe("shipped");
    await expect(replaceShipment(db, ADMIN, s.id)).rejects.toThrow(/delivered/);
    await moveShipment(db, ADMIN, s.id, "delivered", now);
    expect((await load(r.id)).status).toBe("delivered");
    await replaceShipment(db, ADMIN, s.id);
    const [second] = await db.select().from(schema.shipments).where(eq(schema.shipments.replacesId, s.id));
    expect(second).toMatchObject({ status: "pending", address: { city: "Mumbai" } });
    await moveShipment(db, ADMIN, second.id, "packed", now);
    await moveShipment(db, ADMIN, second.id, "shipped", now, tracking);
    expect((await load(r.id)).status).toBe("delivered"); // the run itself stays finished
  });

  test("events, prices, the featured event and roles", async () => {
    const parsed = parseEvent(get(event));
    if (!parsed.ok) throw new Error(parsed.error);
    const id = await saveEvent(db, ADMIN, null, parsed.value);
    await expect(saveEvent(db, ADMIN, null, parsed.value)).rejects.toThrow(/web address/);
    await savePrice(db, ADMIN, { eventId: id, kind: "entry" }, 69_900, true);
    await savePrice(db, ADMIN, { eventId: id, kind: "entry" }, 79_900, true);
    expect(await db.select().from(schema.products).where(eq(schema.products.eventId, id))).toMatchObject([{ pricePaise: 79_900, kind: "entry" }]);

    const [west] = await db.select().from(schema.events).where(eq(schema.events.slug, "west"));
    await expect(saveEvent(db, ADMIN, west.id, { ...parsed.value, slug: "west-2" })).rejects.toThrow(/registered/);
    await setFeatured(db, ADMIN, west.id);
    await setFeatured(db, ADMIN, id);
    expect(await db.select().from(schema.events).where(eq(schema.events.isFeatured, true))).toMatchObject([{ id }]);

    await expect(setRole(db, ADMIN, ADMIN, "runner")).rejects.toThrow(/your own/);
    await setRole(db, ADMIN, RUNNER, "reviewer");
    expect(await actions()).toEqual(expect.arrayContaining(["event_created", "price_changed", "featured_changed", "role_changed", "shipment_replaced"]));
  });
});
