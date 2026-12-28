/**
 * What the app needs from an auth provider. Two implementations:
 * - lib/auth/supabase.ts: Supabase Auth (production, and any time the Supabase keys are set).
 * - lib/auth/local.ts: an in-memory stand-in for local development and tests, like db/local.ts.
 *   It "sends" codes and links to an outbox shown at /dev/outbox and in the terminal.
 *
 * Both keep the session in cookies, so these methods may only be called where cookies can be
 * written (server actions and route handlers), except currentUser(), which only reads them.
 */

export type AuthUser = { id: string; email: string };

export type AuthFailure =
  | "invalid_credentials" // wrong email or password (never says which)
  | "email_not_confirmed" // signed up but never entered the code
  | "invalid_code" // wrong, expired or used code or link
  | "weak_password" // the provider's own password check
  | "same_password" // reset to the password already in use
  | "rate_limited"
  | "unknown";

export type AuthResult = { ok: true; user: AuthUser } | { ok: false; reason: AuthFailure };

/** Why a one-time code was sent: confirming a new account, or logging in without a password. */
export type CodePurpose = "signup" | "login";

export interface AuthBackend {
  readonly mode: "local" | "supabase";

  /** The signed-in user, checked (not just decoded) from the session cookie. */
  currentUser(): Promise<AuthUser | null>;

  /**
   * Create an unconfirmed account and email a 6-digit code.
   * `userId` is null when the email already has an account: providers hide that from the caller
   * so sign-up cannot be used to find out who has an account.
   */
  signUp(email: string, password: string): Promise<{ ok: true; userId: string | null } | { ok: false; reason: AuthFailure }>;

  /** Email a new code: a sign-up code for an unconfirmed account, else a log-in code. Silent if there is no account. */
  sendCode(email: string, purpose: CodePurpose): Promise<{ ok: true } | { ok: false; reason: AuthFailure }>;

  signInWithPassword(email: string, password: string): Promise<AuthResult>;

  /** Check a code from sendCode or signUp, confirm the email if needed, and start a session. */
  verifyCode(email: string, code: string): Promise<AuthResult>;

  /** Email a link to /auth/callback?token_hash=...&type=recovery. Silent if there is no account. */
  sendPasswordReset(email: string, origin: string): Promise<{ ok: true } | { ok: false; reason: AuthFailure }>;

  /** Check the token from a reset link and start a session, so the runner can set a new password. */
  verifyRecoveryToken(tokenHash: string): Promise<AuthResult>;

  /** Set a new password for the signed-in user. */
  updatePassword(password: string): Promise<{ ok: true } | { ok: false; reason: AuthFailure }>;

  /** Google: the URL to send the browser to, or null when Google sign-in is not available. */
  googleSignInUrl(redirectTo: string): Promise<string | null>;

  /** Google: finish sign-in with the code Google's redirect brings back. */
  exchangeOAuthCode(code: string): Promise<AuthResult & { fullName?: string }>;

  /** Remove the account itself. Rows that belong to it go through the database's own delete rules. */
  deleteAccount(userId: string, email: string): Promise<void>;
  signOut(): Promise<void>;
}
