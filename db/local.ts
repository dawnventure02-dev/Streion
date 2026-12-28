/**
 * An in-memory Postgres (PGlite) that looks enough like Supabase for our migrations and policies:
 * the auth schema, auth.uid(), the API roles and their grants. Used by the tests, and by the app
 * when no DATABASE_URL is set (local development before a Supabase project exists).
 */
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { addDays, istDate } from "@/lib/event-status";
import * as schema from "./schema";
import { seed, type Db } from "./seed";

/** What a Supabase project already has before our migration runs. */
export const SUPABASE_BEFORE = `
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
`;

/** Supabase grants the API roles full table privileges and relies on RLS to limit them. */
export const SUPABASE_AFTER = `
  grant usage on schema public, auth to anon, authenticated;
  grant all on all tables in schema public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

export const MIGRATIONS_FOLDER = path.join(process.cwd(), "db", "migrations");

/**
 * For browser tests only (playwright.config.ts): the Konkan run is open around today, whatever the
 * date, so tests of registering and proof don't depend on the season calendar.
 */
async function openTestEvent(db: Db) {
  const now = new Date();
  const day = (offset: number) => addDays(istDate(now), offset);
  await db
    .update(schema.events)
    .set({
      opensAt: new Date(now.getTime() - 20 * 86_400_000),
      registrationClosesAt: new Date(now.getTime() + 20 * 86_400_000),
      runWindowStart: day(-10),
      runWindowEnd: day(20),
    })
    .where(eq(schema.events.slug, "west"));
}

/** A migrated (and optionally seeded) in-memory database. */
export async function createLocalDb({ withSeed = true } = {}) {
  const client = new PGlite();
  await client.exec(SUPABASE_BEFORE);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  await client.exec(SUPABASE_AFTER);
  if (withSeed) await seed(db);
  if (withSeed && process.env.STREION_TEST_DATES === "1") await openTestEvent(db);
  return { client, db };
}
