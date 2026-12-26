/**
 * Sign-up and log-in rules as plain functions (no server or browser APIs), so they are unit-tested
 * and shared by the forms and the server actions.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The email, trimmed and lower-cased, or null if it isn't one. */
export function normalizeEmail(input: unknown): string | null {
  const email = String(input ?? "")
    .trim()
    .toLowerCase();
  return EMAIL.test(email) && email.length <= 254 ? email : null;
}

/**
 * An Indian mobile number as "+91" and 10 digits, or null.
 * Accepts spaces, dashes and brackets, and a leading +91, 91 or 0. Indian mobiles start with 6 to 9.
 */
export function normalizeIndianMobile(input: unknown): string | null {
  const digits = String(input ?? "").replace(/[\s\-()]/g, "");
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? `+91${match[1]}` : null;
}

export type LoginIdentifier = { kind: "email"; email: string } | { kind: "phone"; phone: string };

/** The "Email or mobile number" field: an email if it has an @, otherwise a mobile number. */
export function parseIdentifier(input: unknown): LoginIdentifier | null {
  const raw = String(input ?? "").trim();
  if (raw.includes("@")) {
    const email = normalizeEmail(raw);
    return email ? { kind: "email", email } : null;
  }
  const phone = normalizeIndianMobile(raw);
  return phone ? { kind: "phone", phone } : null;
}

export const PASSWORD_HINT = "At least 8 characters, with a number or symbol.";

/**
 * Why a new password is not allowed, in words for the runner, or null if it is fine.
 * Shown under the password field on sign-up and reset (design 08a).
 */
export function passwordProblem(password: string): string | null {
  if (!password) return "Choose a password.";
  if ([...password].length < 8) return "Use at least 8 characters.";
  // Letters and accents in any script, and spaces, are not a number or symbol.
  if (!/[^\p{L}\p{M}\s]/u.test(password)) return "Add a number or symbol.";
  // Supabase hashes with bcrypt, which cannot use more than 72 bytes.
  if (new TextEncoder().encode(password).length > 72) return "That password is too long. Use a shorter one.";
  return null;
}

/** A one-time code as typed (spaces allowed), or null unless it is exactly 6 digits. */
export function normalizeCode(input: unknown): string | null {
  const code = String(input ?? "").replace(/\s/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

export const DEFAULT_AFTER_LOGIN = "/dashboard";

/**
 * Where to go after logging in. Only paths on this site are allowed, so a crafted
 * `/login?next=https://evil.example` link cannot send a runner elsewhere.
 */
export function safeNextPath(next: unknown): string {
  const path = String(next ?? "");
  // "//host" and "/\host" are protocol-relative URLs to another site in browsers.
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return DEFAULT_AFTER_LOGIN;
  if (/[\u0000-\u001f]/.test(path)) return DEFAULT_AFTER_LOGIN;
  return path;
}

/** "Aarav Sharma" -> "AS", for the avatar in the header. */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((p) => p[0]!.toUpperCase()).join("") || "?";
}

/** "Good morning" / "Good afternoon" / "Good evening", by the hour in India (design 10). */
export function greeting(now: Date): string {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
