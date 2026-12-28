"use server";

import { redirect } from "next/navigation";
import { clearPending, emailForPhone, ensureProfile, getAuth, getCurrentUser, getPending, phoneInUse, setPending, siteOrigin } from "@/lib/auth";
import {
  normalizeCode,
  normalizeEmail,
  normalizeIndianMobile,
  parseIdentifier,
  passwordProblem,
  safeNextPath,
} from "@/lib/auth-rules";
import { NOT_HUMAN, passesBotCheck, TOO_MANY, tooMany } from "@/lib/guard";
import type { AuthFailure } from "@/lib/auth/types";

/**
 * Sign up, log in, one-time codes and password reset (designs 08a, 08b).
 * Tries are limited per account and per network (lib/guard.ts), on top of the providers' own limits.
 */

export type FormState = {
  /** Shown above the button, for problems that aren't about one field. */
  error?: string;
  /** Shown under each field. */
  fieldErrors?: Partial<Record<string, string>>;
  /** Shown in green, e.g. "We sent a new code". */
  message?: string;
  /** What was typed (never passwords), so a failed submit doesn't empty the form. */
  values?: Record<string, string>;
} | null;

const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

const GENERIC: Record<AuthFailure, string> = {
  invalid_credentials: "That password doesn’t match this account. Try again or reset it.",
  email_not_confirmed: "Confirm your email first: we sent you a code.",
  invalid_code: "That code is wrong or has expired. Check the latest email, or send a new code.",
  weak_password: "Choose a stronger password: this one is too easy to guess.",
  same_password: "That is your current password. Choose a new one.",
  rate_limited: "Too many tries. Wait a few minutes, then try again.",
  unknown: "Something went wrong on our side. Please try again.",
};

export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { fullName: text(fd, "fullName"), email: text(fd, "email"), phone: text(fd, "phone") };
  const password = String(fd.get("password") ?? "");
  const email = normalizeEmail(values.email);
  const phone = normalizeIndianMobile(values.phone);
  const fieldErrors: Record<string, string> = {};

  if (values.fullName.length < 2 || values.fullName.length > 80) fieldErrors.fullName = "Enter your name as it should appear on your certificate.";
  if (!email) fieldErrors.email = "Enter an email address like name@example.com.";
  if (!phone) fieldErrors.phone = "Enter a 10-digit Indian mobile number, like 98765 43210.";
  else if (await phoneInUse(phone)) fieldErrors.phone = "This number is already on an account. Log in instead, or use another number.";
  const weak = passwordProblem(password);
  if (weak) fieldErrors.password = weak;
  if (fd.get("adult") !== "on") fieldErrors.adult = "Streion accounts are for adults. School runs are registered by a teacher or parent.";
  if (Object.keys(fieldErrors).length > 0 || !email || !phone) return { fieldErrors, values };

  if (!(await passesBotCheck(fd))) return { error: NOT_HUMAN, values };
  if (await tooMany("signup", email)) return { error: TOO_MANY, values };
  const auth = await getAuth();
  const result = await auth.signUp(email, password);
  if (!result.ok) {
    return result.reason === "weak_password" ? { fieldErrors: { password: GENERIC.weak_password }, values } : { error: GENERIC[result.reason], values };
  }
  if (result.userId) {
    const profile = { fullName: values.fullName, emailOptIn: fd.get("emailOptIn") === "on", adultConfirmedAt: new Date() };
    try {
      await ensureProfile(result.userId, { ...profile, phone });
    } catch {
      // Someone took the number between the check and now: keep the account, without the number.
      await ensureProfile(result.userId, profile);
    }
  }
  await setPending({ email, purpose: "signup", next: safeNextPath(fd.get("next")) });
  redirect("/verify");
}

/** Turns the "Email or mobile number" field into an email, or an error for the form. */
async function identifierEmail(raw: string): Promise<{ email: string } | { error: string }> {
  const id = parseIdentifier(raw);
  if (!id) return { error: "Enter your email, or a 10-digit mobile number." };
  if (id.kind === "email") return { email: id.email };
  const email = await emailForPhone(id.phone);
  return email ? { email } : { error: "We couldn’t find an account with that mobile number. Try your email instead." };
}

export async function logIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { identifier: text(fd, "identifier") };
  const password = String(fd.get("password") ?? "");
  const next = safeNextPath(fd.get("next"));
  // Before the look-up, so this form can't be used to test which numbers have accounts.
  if (await tooMany("login", values.identifier.toLowerCase().slice(0, 254))) return { error: TOO_MANY, values };
  const found = await identifierEmail(values.identifier);
  if ("error" in found) return { fieldErrors: { identifier: found.error }, values };
  if (!password) return { fieldErrors: { password: "Enter your password." }, values };

  const auth = await getAuth();
  const result = await auth.signInWithPassword(found.email, password);
  if (!result.ok) {
    if (result.reason === "email_not_confirmed") {
      await auth.sendCode(found.email, "signup");
      await setPending({ email: found.email, purpose: "signup", next });
      redirect("/verify");
    }
    return result.reason === "invalid_credentials"
      ? { fieldErrors: { password: GENERIC.invalid_credentials }, values }
      : { error: GENERIC[result.reason], values };
  }
  redirect(next);
}

export async function sendLoginCode(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { identifier: text(fd, "identifier") };
  if (await tooMany("code", values.identifier.toLowerCase().slice(0, 254))) return { error: TOO_MANY, values };
  const found = await identifierEmail(values.identifier);
  if ("error" in found) return { fieldErrors: { identifier: found.error }, values };
  const result = await (await getAuth()).sendCode(found.email, "login");
  if (!result.ok) return { error: GENERIC[result.reason], values };
  await setPending({ email: found.email, purpose: "login", next: safeNextPath(fd.get("next")) });
  redirect("/verify");
}

export async function verifyCode(_prev: FormState, fd: FormData): Promise<FormState> {
  const pending = await getPending();
  if (!pending) return { error: "This page has expired. Log in again to get a new code." };
  const code = normalizeCode(fd.get("code"));
  if (!code) return { fieldErrors: { code: "Enter the 6 digits from the email." } };
  if (await tooMany("verify", pending.email)) return { error: TOO_MANY };
  const result = await (await getAuth()).verifyCode(pending.email, code);
  if (!result.ok) return result.reason === "invalid_code" ? { fieldErrors: { code: GENERIC.invalid_code } } : { error: GENERIC[result.reason] };
  await clearPending();
  redirect(pending.next);
}

export async function resendCode(): Promise<FormState> {
  const pending = await getPending();
  if (!pending) return { error: "This page has expired. Log in again to get a new code." };
  if (await tooMany("code", pending.email)) return { error: TOO_MANY };
  const result = await (await getAuth()).sendCode(pending.email, pending.purpose);
  return result.ok ? { message: "We sent a new code. It replaces the old one." } : { error: GENERIC[result.reason] };
}

export async function requestPasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { email: text(fd, "email") };
  const email = normalizeEmail(values.email);
  if (!email) return { fieldErrors: { email: "Enter the email address you signed up with." }, values };
  if (await tooMany("code", email)) return { error: TOO_MANY, values };
  const result = await (await getAuth()).sendPasswordReset(email, await siteOrigin());
  if (!result.ok) return { error: GENERIC[result.reason], values };
  // The same answer whether or not the account exists.
  return { message: `If ${email} has a Streion account, a link to reset the password is on its way. It works for an hour.`, values };
}

export async function setNewPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await getCurrentUser())) return { error: "This reset link has expired. Ask for a new one." };
  const password = String(fd.get("password") ?? "");
  const weak = passwordProblem(password);
  if (weak) return { fieldErrors: { password: weak } };
  const result = await (await getAuth()).updatePassword(password);
  if (!result.ok) {
    const message = GENERIC[result.reason];
    return result.reason === "weak_password" || result.reason === "same_password" ? { fieldErrors: { password: message } } : { error: message };
  }
  redirect("/dashboard?password=updated");
}

export async function continueWithGoogle(fd: FormData) {
  const next = safeNextPath(fd.get("next"));
  const url = await (await getAuth()).googleSignInUrl(`${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`);
  redirect(url ?? "/login");
}

export async function logOut() {
  await (await getAuth()).signOut();
  redirect("/");
}
