/**
 * Limits on repeated tries, counted in Postgres (rate_limits) so every server instance shares them.
 * Keys are hashed: the table never holds an email or IP address.
 */
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";

/** `each`: tries per account or email. `ip`: tries per network, kept generous because mobile carriers share addresses. */
export const LIMITS = {
  login: { each: 10, ip: 60, minutes: 15 },
  code: { each: 6, ip: 40, minutes: 60 },
  verify: { each: 10, ip: 60, minutes: 15 },
  signup: { each: 6, ip: 30, minutes: 60 },
  notify: { each: 10, ip: 40, minutes: 60 },
  enquiry: { each: 5, ip: 15, minutes: 60 },
  upload: { each: 40, ip: 200, minutes: 60 },
  proof: { each: 60, ip: 300, minutes: 60 },
  checkout: { each: 30, ip: 200, minutes: 60 },
} as const;
export type LimitedAction = keyof typeof LIMITS;

/** Count one try. True while it is within the limit. One statement, so parallel tries can't slip through. */
export async function countTry(db: Db, key: string, max: number, minutes: number, now: Date): Promise<boolean> {
  const resetsAt = new Date(now.getTime() + minutes * 60_000);
  const expired = sql`${schema.rateLimits.resetsAt} <= ${now.toISOString()}::timestamptz`;
  const [row] = await db
    .insert(schema.rateLimits)
    .values({ key: createHash("sha256").update(key).digest("base64url"), hits: 1, resetsAt })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        hits: sql`case when ${expired} then 1 else ${schema.rateLimits.hits} + 1 end`,
        resetsAt: sql`case when ${expired} then excluded.resets_at else ${schema.rateLimits.resetsAt} end`,
      },
    })
    .returning({ hits: schema.rateLimits.hits });
  return row.hits <= max;
}
