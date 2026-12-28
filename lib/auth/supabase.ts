import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { AuthError } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { supabaseConfig } from "./config";
import type { AuthBackend, AuthFailure, AuthResult } from "./types";

/**
 * Supabase Auth. The session lives in Supabase's own cookies (sb-<project>-auth-token), which
 * proxy.ts refreshes on each request.
 *
 * The Supabase project's email templates must match (docs/HANDOFF.md, "What Step 5 needs"):
 * "Confirm signup" and "Magic link" show {{ .Token }} (the 6-digit code), and "Reset password"
 * links to {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery.
 */
async function client() {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase Auth is not configured.");
  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

function failure(error: AuthError | null): AuthFailure {
  switch (error?.code) {
    case "invalid_credentials":
      return "invalid_credentials";
    case "email_not_confirmed":
      return "email_not_confirmed";
    case "otp_expired":
    case "bad_code_verifier":
    case "flow_state_expired":
    case "flow_state_not_found":
      return "invalid_code";
    case "weak_password":
      return "weak_password";
    case "same_password":
      return "same_password";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "rate_limited";
    default:
      if (error?.status === 429) return "rate_limited";
      console.error("[streion] Supabase Auth error", error?.code, error?.message);
      return "unknown";
  }
}

const fail = (error: AuthError | null) => ({ ok: false as const, reason: failure(error) });

function session(user: { id: string; email?: string } | null | undefined, error: AuthError | null): AuthResult {
  if (error || !user) return fail(error);
  return { ok: true, user: { id: user.id, email: user.email ?? "" } };
}

export const supabaseAuth: AuthBackend = {
  mode: "supabase",

  async currentUser() {
    const sb = await client();
    // getClaims verifies the token's signature; getSession alone would trust the cookie.
    const { data, error } = await sb.auth.getClaims();
    if (error || !data?.claims.sub) return null;
    return { id: data.claims.sub, email: String(data.claims.email ?? "") };
  },

  async signUp(email, password) {
    const sb = await client();
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) return fail(error);
    // An email that already has an account comes back as a user with no identities.
    const isNew = (data.user?.identities?.length ?? 0) > 0;
    return { ok: true, userId: isNew ? data.user!.id : null };
  },

  async sendCode(email, purpose) {
    const sb = await client();
    const { error } =
      purpose === "signup"
        ? await sb.auth.resend({ type: "signup", email })
        : await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    // An unknown email must look the same as a known one.
    if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") return fail(error);
    return { ok: true };
  },

  async signInWithPassword(email, password) {
    const sb = await client();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    return session(data.user, error);
  },

  async verifyCode(email, code) {
    const sb = await client();
    // "email" covers both the sign-up confirmation code and the log-in code.
    const { data, error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
    return session(data.user, error);
  },

  async sendPasswordReset(email, origin) {
    const sb = await client();
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
    if (error && error.code !== "user_not_found") return fail(error);
    return { ok: true };
  },

  async verifyRecoveryToken(tokenHash) {
    const sb = await client();
    const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    return session(data.user, error);
  },

  async updatePassword(password) {
    const sb = await client();
    const { error } = await sb.auth.updateUser({ password });
    return error ? fail(error) : { ok: true };
  },

  async googleSignInUrl(redirectTo) {
    const sb = await client();
    const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } });
    return error ? null : data.url;
  },

  async exchangeOAuthCode(code) {
    const sb = await client();
    const { data, error } = await sb.auth.exchangeCodeForSession(code);
    const result = session(data.user, error);
    const meta = data.user?.user_metadata as { full_name?: string; name?: string } | undefined;
    return { ...result, fullName: meta?.full_name ?? meta?.name };
  },

  async deleteAccount(userId) {
    // The database role owns auth.users, so this needs no service key. Sessions go with the row.
    const db = await getDb();
    await db.execute(sql`delete from auth.users where id = ${userId}`);
  },

  async signOut() {
    const sb = await client();
    await sb.auth.signOut();
  },
};
