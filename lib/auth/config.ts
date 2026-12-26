/**
 * Which auth provider runs. No "server-only" here: proxy.ts reads it too.
 *
 * - NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY set: Supabase Auth.
 * - Neither set and no DATABASE_URL: the local stand-in (lib/auth/local.ts), outside production.
 * - DATABASE_URL without the Supabase keys is refused: the local stand-in would write fake users
 *   into the real auth.users table.
 */

export type SupabaseConfig = { url: string; key: string };

export function supabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function authMode(): "supabase" | "local" {
  if (supabaseConfig()) return "supabase";
  if (process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is set but Supabase Auth is not: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.",
    );
  }
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Supabase Auth is not configured. Production must not use the local auth stand-in.");
  }
  return "local";
}

/** "Continue with Google" shows only once the Google provider is set up in Supabase (AUTH_GOOGLE_ENABLED=true). */
export function googleEnabled(): boolean {
  return supabaseConfig() !== null && process.env.AUTH_GOOGLE_ENABLED === "true";
}

/** Cookie set by the local stand-in. proxy.ts uses it, with Supabase's, to spot a likely session. */
export const LOCAL_SESSION_COOKIE = "streion_session";

/** Remembers which email a code was sent to, between the form and /verify (never put in the URL). */
export const PENDING_COOKIE = "streion_pending";
