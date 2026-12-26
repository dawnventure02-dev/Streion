import "server-only";
import { createHmac, randomBytes, randomInt, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { LOCAL_SESSION_COOKIE } from "./config";
import type { AuthBackend, AuthResult, AuthUser, CodePurpose } from "./types";

/**
 * Local stand-in for Supabase Auth, used only with the in-memory database (lib/auth/config.ts).
 * Everything lives in this process and is lost on restart, like the database itself.
 * Emails are not sent: they go to an outbox shown at /dev/outbox and printed in the terminal.
 */

type LocalAccount = { id: string; email: string; salt: string; hash: string; confirmed: boolean };
type PendingCode = { code: string; expiresAt: number; attemptsLeft: number };
export type OutboxMail = { to: string; subject: string; body: string; sentAt: Date };

const CODE_MINUTES = 10;
const RESET_MINUTES = 60;
const SESSION_DAYS = 7;

const state = ((globalThis as unknown as { streionLocalAuth?: ReturnType<typeof freshState> }).streionLocalAuth ??= freshState());

function freshState() {
  return {
    secret: randomBytes(32), // signs session cookies; a restart logs everyone out
    accounts: new Map<string, LocalAccount>(), // by email
    codes: new Map<string, PendingCode>(), // by email
    resetTokens: new Map<string, { email: string; expiresAt: number }>(),
    outbox: [] as OutboxMail[],
  };
}

/** The newest emails first (for /dev/outbox and the end-to-end tests). */
export function localOutbox(): readonly OutboxMail[] {
  return [...state.outbox].reverse();
}

function send(to: string, subject: string, body: string) {
  state.outbox.push({ to, subject, body, sentAt: new Date() });
  if (state.outbox.length > 50) state.outbox.shift();
  console.info(`[streion] Local auth email to ${to}: ${subject}\n${body}`);
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, hash: scryptSync(password, salt, 32).toString("hex") };
}

function passwordMatches(account: LocalAccount, password: string) {
  const { hash } = hashPassword(password, account.salt);
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(account.hash, "hex"));
}

function sign(value: string) {
  return createHmac("sha256", state.secret).update(value).digest("base64url");
}

async function startSession(account: LocalAccount): Promise<AuthResult> {
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  const value = `${account.id}.${expires}`;
  (await cookies()).set(LOCAL_SESSION_COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
  return { ok: true, user: { id: account.id, email: account.email } };
}

function accountById(id: string) {
  for (const a of state.accounts.values()) if (a.id === id) return a;
  return undefined;
}

function issueCode(email: string, purpose: CodePurpose) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  state.codes.set(email, { code, expiresAt: Date.now() + CODE_MINUTES * 60_000, attemptsLeft: 5 });
  const subject = purpose === "signup" ? "Confirm your Streion account" : "Your Streion log-in code";
  send(email, subject, `Your code is ${code}. It works for ${CODE_MINUTES} minutes.`);
}

export const localAuth: AuthBackend = {
  mode: "local",

  async currentUser(): Promise<AuthUser | null> {
    const raw = (await cookies()).get(LOCAL_SESSION_COOKIE)?.value;
    if (!raw) return null;
    const [id, expires, signature] = raw.split(".");
    if (!id || !expires || !signature) return null;
    const expected = Buffer.from(sign(`${id}.${expires}`));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    await io(); // reading the clock: never during a prerender
    if (Number(expires) < Date.now()) return null;
    const account = accountById(id);
    return account?.confirmed ? { id: account.id, email: account.email } : null;
  },

  async signUp(email, password) {
    if (state.accounts.has(email)) return { ok: true, userId: null };
    const account: LocalAccount = { id: randomUUID(), email, ...hashPassword(password), confirmed: false };
    // profiles.user_id references auth.users, so the user needs a row there too.
    const db = await getDb();
    await db.execute(sql`insert into auth.users (id, email) values (${account.id}, ${email})`);
    state.accounts.set(email, account);
    issueCode(email, "signup");
    return { ok: true, userId: account.id };
  },

  async sendCode(email, purpose) {
    const account = state.accounts.get(email);
    if (account) issueCode(email, account.confirmed ? purpose : "signup");
    return { ok: true };
  },

  async signInWithPassword(email, password) {
    const account = state.accounts.get(email);
    if (!account || !passwordMatches(account, password)) return { ok: false, reason: "invalid_credentials" };
    if (!account.confirmed) return { ok: false, reason: "email_not_confirmed" };
    return startSession(account);
  },

  async verifyCode(email, code) {
    const pending = state.codes.get(email);
    const account = state.accounts.get(email);
    if (!pending || !account || pending.expiresAt < Date.now() || pending.attemptsLeft <= 0) {
      return { ok: false, reason: "invalid_code" };
    }
    if (pending.code !== code) {
      pending.attemptsLeft -= 1;
      return { ok: false, reason: "invalid_code" };
    }
    state.codes.delete(email);
    account.confirmed = true;
    return startSession(account);
  },

  async sendPasswordReset(email, origin) {
    if (!state.accounts.has(email)) return { ok: true };
    const token = randomBytes(24).toString("base64url");
    state.resetTokens.set(token, { email, expiresAt: Date.now() + RESET_MINUTES * 60_000 });
    const link = `${origin}/auth/callback?token_hash=${token}&type=recovery`;
    send(email, "Reset your Streion password", `Open this link to choose a new password: ${link}`);
    return { ok: true };
  },

  async verifyRecoveryToken(tokenHash) {
    const entry = state.resetTokens.get(tokenHash);
    state.resetTokens.delete(tokenHash); // one use only
    const account = entry && state.accounts.get(entry.email);
    if (!entry || !account || entry.expiresAt < Date.now()) return { ok: false, reason: "invalid_code" };
    account.confirmed = true; // the link proves the email, as with Supabase
    return startSession(account);
  },

  async updatePassword(password) {
    const user = await localAuth.currentUser();
    const account = user && state.accounts.get(user.email);
    if (!account) return { ok: false, reason: "invalid_credentials" };
    if (passwordMatches(account, password)) return { ok: false, reason: "same_password" };
    Object.assign(account, hashPassword(password));
    return { ok: true };
  },

  async googleSignInUrl() {
    return null;
  },

  async exchangeOAuthCode() {
    return { ok: false, reason: "invalid_code" };
  },

  async signOut() {
    (await cookies()).delete(LOCAL_SESSION_COOKIE);
  },
};
