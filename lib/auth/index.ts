import "server-only";
import { eq } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/db";
import { DEFAULT_AFTER_LOGIN } from "@/lib/auth-rules";
import { authMode, PENDING_COOKIE } from "./config";
import type { AuthBackend, CodePurpose } from "./types";

/**
 * The one place pages and actions get auth from (the "data access layer").
 * Pages call getCurrentUser() inside a <Suspense> boundary: it reads cookies, so it can't be
 * part of the prerendered shell.
 */

export async function getAuth(): Promise<AuthBackend> {
  return authMode() === "supabase" ? (await import("./supabase")).supabaseAuth : (await import("./local")).localAuth;
}

export type CurrentUser = { id: string; email: string; fullName: string; role: "runner" | "admin" | "reviewer" };

/** The signed-in runner with their profile, or null. Cached for one request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await (await getAuth()).currentUser();
  if (!user) return null;
  const db = await getDb();
  const [profile] = await db
    .select({ fullName: schema.profiles.fullName, role: schema.profiles.role })
    .from(schema.profiles)
    .where(eq(schema.profiles.userId, user.id));
  return { ...user, fullName: profile?.fullName ?? user.email.split("@")[0], role: localRole(user.email) ?? profile?.role ?? "runner" };
});

/** Local development only: admin...@streion.test and reviewer...@streion.test get those roles without a database edit. */
function localRole(email: string): "admin" | "reviewer" | null {
  if (authMode() !== "local" || process.env.VERCEL) return null;
  return (/^(admin|reviewer)[^@]*@streion\.test$/.exec(email)?.[1] as "admin" | "reviewer" | undefined) ?? null;
}

/** For admin pages and actions. Everyone else gets "not found", so the panel doesn't reveal itself. */
export async function requireRole(roles: readonly ("admin" | "reviewer")[], returnTo = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role === "runner" || !roles.includes(user.role)) notFound();
  return user;
}

/** For protected pages: the runner, or a redirect to /login that comes back here afterwards. */
export async function requireUser(returnTo = DEFAULT_AFTER_LOGIN): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** The email of the account with this mobile number, for "Email or mobile number" log-in. */
export async function emailForPhone(phone: string): Promise<string | null> {
  const db = await getDb();
  const [row] = await db
    .select({ email: authUsers.email })
    .from(schema.profiles)
    .innerJoin(authUsers, eq(authUsers.id, schema.profiles.userId))
    .where(eq(schema.profiles.phone, phone));
  return row?.email ?? null;
}

export async function phoneInUse(phone: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ id: schema.profiles.id }).from(schema.profiles).where(eq(schema.profiles.phone, phone));
  return Boolean(row);
}

/** One profile per account. Google accounts get theirs on first sign-in. */
export async function ensureProfile(userId: string, values: { fullName: string; phone?: string | null; emailOptIn?: boolean; adultConfirmedAt?: Date }) {
  const db = await getDb();
  await db
    .insert(schema.profiles)
    .values({ userId, fullName: values.fullName, phone: values.phone ?? null, emailOptIn: values.emailOptIn ?? false, adultConfirmedAt: values.adultConfirmedAt })
    .onConflictDoNothing({ target: schema.profiles.userId });
}

/* Between "send me a code" and /verify, the email waits in a short-lived cookie, not in the URL. */

type Pending = { email: string; purpose: CodePurpose; next: string };

export async function setPending(pending: Pending) {
  (await cookies()).set(PENDING_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 60,
  });
}

export async function getPending(): Promise<Pending | null> {
  const raw = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Pending>;
    if (typeof value.email !== "string" || (value.purpose !== "signup" && value.purpose !== "login")) return null;
    return { email: value.email, purpose: value.purpose, next: typeof value.next === "string" ? value.next : DEFAULT_AFTER_LOGIN };
  } catch {
    return null;
  }
}

export async function clearPending() {
  (await cookies()).delete(PENDING_COOKIE);
}

/** This site's origin, for links in emails. NEXT_PUBLIC_SITE_URL wins, so a forged Host header can't change it. */
export async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
