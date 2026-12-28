// @vitest-environment node
/**
 * Runs the real migration and seed on an in-memory Postgres (PGlite), with Supabase's auth schema,
 * roles and grants imitated, then checks row-level security as anonymous visitors and as two users.
 */
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { eventStatus, returnLabel } from "@/lib/event-status";
import { createLocalDb } from "./local";
import * as schema from "./schema";
import { countRows, seed, type Db } from "./seed";
import { ist } from "./seed-data";

const ALICE = "00000000-0000-4000-8000-00000000000a";
const BOB = "00000000-0000-4000-8000-00000000000b";

let client: PGlite;
let db: Db;

/** Run `query` the way Supabase's Data API would: as `role`, signed in as `userId` (or anonymous). */
async function asApi<T>(role: "anon" | "authenticated", userId: string | null, query: string, params: unknown[] = []) {
  return client.transaction(async (tx: Transaction) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query<T>(query, params)).rows;
  });
}

const countAs = async (role: "anon" | "authenticated", userId: string | null, table: string) =>
  Number((await asApi<{ n: number }>(role, userId, `select count(*)::int as n from ${table}`))[0].n);

beforeAll(async () => {
  ({ client, db } = await createLocalDb());

  // Two runners: Alice has paid for West, Bob has not.
  await client.exec(`insert into auth.users (id, email) values ('${ALICE}', 'alice@example.com'), ('${BOB}', 'bob@example.com')`);
  const west = (await client.query<{ id: string }>(`select id from events where slug = 'west'`)).rows[0].id;
  const reg = `insert into registrations (user_id, event_id, distance_km, activity, status, terms_version_accepted, privacy_version_accepted)
               values ($1, $2, 21, 'run', $3, '2026-12', '2026-12') returning id`;
  const aliceReg = (await client.query<{ id: string }>(reg, [ALICE, west, "registered"])).rows[0].id;
  await client.query(reg, [BOB, west, "pending_payment"]);
  const order = (
    await client.query<{ id: string }>(
      `insert into orders (user_id, registration_id, status, total_paise, razorpay_order_id) values ($1, $2, 'paid', 79900, 'order_A') returning id`,
      [ALICE, aliceReg],
    )
  ).rows[0].id;
  await client.query(
    `insert into payments (order_id, razorpay_order_id, razorpay_payment_id, amount_paise, status) values ($1, 'order_A', 'pay_A', 79900, 'captured')`,
    [order],
  );
}, 60_000);

afterAll(async () => {
  await client?.close();
});

describe("migration", () => {
  test("creates all 30 tables, each with row-level security on", async () => {
    const tables = await client.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' order by 1`,
    );
    expect(tables.rows).toHaveLength(30);
    expect(tables.rows.filter((t) => !t.relrowsecurity).map((t) => t.relname)).toEqual([]);
  });
});

describe("seed", () => {
  test("fills the content tables", async () => {
    expect(await countRows(db)).toEqual({
      regions: 8,
      events: 21,
      postcards: 6,
      event_faq: 4,
      faq: 16,
      products: 40, // 21 entries + 16 region t-shirts + the board + 2 passes
      allowed_proof_domains: 4,
      announcements: 1,
      stories: 8,
    });
  });

  test("can run again without duplicating anything", async () => {
    const before = await countRows(db);
    expect(await seed(db)).toEqual(before);
  });

  test("event dates follow the Season 1 calendar", async () => {
    const now = ist("2027-04-10", "12:00:00");
    const rows = await db.select().from(schema.events);
    const status = Object.fromEntries(rows.map((e) => [e.slug, eventStatus(e, now)]));
    expect(status).toMatchObject({
      west: "open",
      "gangetic-plains": "past",
      himalayas: "upcoming",
      "west-catch-up": "upcoming",
      "republic-day-run-2027": "past",
      east: "upcoming",
      "diwali-lights-run-2026": "past",
      "freedom-run-2026": "past",
    });
    const label = (slug: string) => returnLabel(rows.find((e) => e.slug === slug)!, now);
    expect(label("gangetic-plains")).toBe("Catch-up in March 2028");
    expect(label("diwali-lights-run-2026")).toBe("Returns October 2027");
    expect(label("freedom-run-2026")).toBe("Will not return");
  });
});

describe("row-level security (Supabase Data API)", () => {
  test("anyone can read public content", async () => {
    expect(await countAs("anon", null, "regions")).toBe(8);
    expect(await countAs("anon", null, "events")).toBe(12) /* catch-up runs and one festival run are unpublished */;
    expect(await countAs("anon", null, "faq")).toBe(16);
  });

  test("drafts, future announcements, reviews and photos stay behind the server", async () => {
    await client.exec(`
      insert into event_faq (event_id, position, question, answer) select id, 1, 'Draft?', 'Yes' from events where slug = 'holi-colour-run-2027';
      insert into announcements (text, starts_at, ends_at) values ('Secret launch', now() + interval '1 day', now() + interval '2 days');
      insert into reviews (user_id, registration_id, stars, text, status) select user_id, id, 5, 'Great', 'approved' from registrations where user_id = '${ALICE}';
      insert into gallery_photos (user_id, category, file_path, consent, status) values ('${ALICE}', 'medals', 'a.jpg', true, 'approved');`);
    expect((await client.query(`select 1 from event_faq where question = 'Draft?'`)).rows).toHaveLength(1);
    const visible = await asApi<{ question: string }>("anon", null, "select question from event_faq");
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.map((r) => r.question)).not.toContain("Draft?");
    expect(await asApi("anon", null, "select 1 from announcements where text = 'Secret launch'")).toEqual([]);
    for (const table of ["reviews", "gallery_photos"]) {
      expect(await countAs("anon", null, table)).toBe(0);
      expect(await countAs("authenticated", BOB, table)).toBe(0);
      expect(await countAs("authenticated", ALICE, table)).toBe(1);
    }
  });

  test("prices and private tables are never readable", async () => {
    for (const table of ["products", "audit_log", "invoice_counters", "contact_messages", "allowed_proof_domains"]) {
      expect(await countAs("anon", null, table)).toBe(0);
      expect(await countAs("authenticated", ALICE, table)).toBe(0);
    }
  });

  test("runners see only their own registrations, orders and payments", async () => {
    expect(await countAs("anon", null, "registrations")).toBe(0);
    expect(await countAs("authenticated", ALICE, "registrations")).toBe(1);
    expect(await countAs("authenticated", BOB, "registrations")).toBe(1);
    expect(await countAs("authenticated", ALICE, "orders")).toBe(1);
    expect(await countAs("authenticated", BOB, "orders")).toBe(0);
    expect(await countAs("authenticated", ALICE, "payments")).toBe(1);
    expect(await countAs("authenticated", BOB, "payments")).toBe(0);
  });

  test("postcards open once a registration is paid", async () => {
    expect(await countAs("anon", null, "postcards")).toBe(0);
    expect(await countAs("authenticated", ALICE, "postcards")).toBe(6); // registered
    expect(await countAs("authenticated", BOB, "postcards")).toBe(0); // pending payment
  });

  test("nothing can be written through the API, even by the owner", async () => {
    await expect(asApi("anon", null, `insert into faq (topic, position, question, answer) values ('x', 1, 'x?', 'x')`)).rejects.toThrow(
      /row-level security/,
    );
    await expect(asApi("authenticated", ALICE, `update registrations set status = 'verified'`)).resolves.toEqual([]);
    const [{ status }] = await asApi<{ status: string }>("authenticated", ALICE, `select status from registrations`);
    expect(status).toBe("registered");
  });
});

describe("data rules", () => {
  test("a region counts once on the board", async () => {
    const region = (await client.query<{ id: string }>(`select id from regions where slug = 'west'`)).rows[0].id;
    const regs = (await client.query<{ id: string }>(`select id from registrations where user_id = $1`, [ALICE])).rows;
    const extra = (
      await client.query<{ id: string }>(
        `insert into registrations (user_id, event_id, distance_km, activity, status, terms_version_accepted, privacy_version_accepted)
         select $1, event_id, 5, 'walk', 'verified', '2026-12', '2026-12' from registrations where id = $2 returning id`,
        [ALICE, regs[0].id],
      )
    ).rows[0].id;
    await client.query(`insert into collected_medals (user_id, region_id, registration_id) values ($1, $2, $3)`, [ALICE, region, regs[0].id]);
    await expect(
      client.query(`insert into collected_medals (user_id, region_id, registration_id) values ($1, $2, $3)`, [ALICE, region, extra]),
    ).rejects.toThrow(/collected_medals_user_region/);
  });

  test("a proof link is used once, unless the earlier proof was rejected", async () => {
    const { alice, bob } = (
      await client.query<{ alice: string; bob: string }>(
        `select (select id from registrations where user_id = $1 limit 1) as alice,
                (select id from registrations where user_id = $2 limit 1) as bob`,
        [ALICE, BOB],
      )
    ).rows[0];
    const proof = `insert into proofs (registration_id, kind, url, claimed_distance_km, activity_date, status)
                   values ($1, 'link', 'https://www.strava.com/activities/1', 21, '2026-12-10', $2)`;
    await client.query(proof, [alice, "rejected"]);
    await client.query(proof, [alice, "in_review"]);
    await expect(client.query(proof, [bob, "in_review"])).rejects.toThrow(/proofs_url_once/);
  });
});
