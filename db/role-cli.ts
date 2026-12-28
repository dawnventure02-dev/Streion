/**
 * Give an account a role: npm run db:role -- someone@example.com admin
 * The first admin has to be made this way; after that, use Admin > Users.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { authUsers } from "drizzle-orm/supabase";
import postgres from "postgres";
import { setRole, type Role } from "../lib/admin/service";
import * as schema from "./schema";

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !["runner", "reviewer", "admin"].includes(role)) throw new Error("Use it like this: npm run db:role -- someone@example.com admin");
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local first.");
  const client = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
  try {
    const db = drizzle(client, { schema });
    const [user] = await db.select({ id: authUsers.id }).from(authUsers).where(eq(authUsers.email, email.toLowerCase()));
    if (!user) throw new Error("No account has this email. Sign up on the site first.");
    await setRole(db, null, user.id, role as Role);
    console.log(`Done: this account is now ${role}.`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
