import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import type { Db } from "./seed";

/**
 * The app's database (server only; importing this from a client component fails the build).
 *
 * - With DATABASE_URL (Supabase): a postgres-js pool.
 * - Without it, outside production: an in-memory Postgres, migrated and seeded on first use, so the
 *   public pages work before a Supabase project exists. Writes are lost when the server restarts.
 *
 * Drizzle connects as the table owner, which skips row-level security. Every query that reads or
 * writes a user's rows must check ownership itself (e.g. `where user_id = session.user.id`).
 */
const globalForDb = globalThis as unknown as { streionDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.streionDb ??= connect();
  return globalForDb.streionDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // prepare: false is required by Supabase's transaction pooler (port 6543).
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema });
  }
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("DATABASE_URL is not set. Production must use the Supabase database.");
  }
  console.warn("[streion] DATABASE_URL is not set: using an in-memory database with the seed data.");
  const { createLocalDb } = await import("./local");
  return (await createLocalDb()).db;
}

export { schema };
