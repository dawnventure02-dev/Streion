/** The admin search box: name, phone, email or bib number. */
import { and, desc, eq, ilike, ne, or, type SQL } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";

/** % and _ are wildcards in LIKE: treat them as typed. */
const contains = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
const digits = (q: string) => q.replace(/[\s\-+()]/g, "");

export async function searchRegistrations(db: Db, query: string) {
  const q = query.trim();
  const match: SQL | undefined = q
    ? or(ilike(schema.profiles.fullName, contains(q)), ilike(authUsers.email, contains(q)), /^\d{4,}$/.test(digits(q)) ? ilike(schema.profiles.phone, contains(digits(q))) : undefined, eq(schema.registrations.bibNumber, q))
    : undefined;
  return db
    .select({ registration: schema.registrations, title: schema.events.title, name: schema.profiles.fullName, email: authUsers.email })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .leftJoin(schema.profiles, eq(schema.profiles.userId, schema.registrations.userId))
    .leftJoin(authUsers, eq(authUsers.id, schema.registrations.userId))
    .where(and(match, q ? undefined : ne(schema.registrations.status, "pending_payment")))
    .orderBy(desc(schema.registrations.createdAt))
    .limit(50);
}

export async function searchUsers(db: Db, query: string) {
  const q = query.trim();
  return db
    .select({ profile: schema.profiles, email: authUsers.email })
    .from(schema.profiles)
    .innerJoin(authUsers, eq(authUsers.id, schema.profiles.userId))
    .where(q ? or(ilike(schema.profiles.fullName, contains(q)), ilike(authUsers.email, contains(q)), /^\d{4,}$/.test(digits(q)) ? ilike(schema.profiles.phone, contains(digits(q))) : undefined) : undefined)
    .orderBy(desc(schema.profiles.createdAt))
    .limit(50);
}
