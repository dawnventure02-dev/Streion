import { defineConfig } from "drizzle-kit";

// Load .env.local when it exists (Next.js loads it for the app; drizzle-kit does not).
try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: `db:generate` works without a database; `db:migrate` will say DATABASE_URL is missing.
}

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  // Only manage our own schema; Supabase owns auth, storage and its roles.
  schemaFilter: ["public"],
  entities: { roles: { provider: "supabase" } },
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  strict: true,
  verbose: true,
});
