import "server-only";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { countTry, LIMITS, type LimitedAction } from "./rate-limit";

export const TOO_MANY = "Too many tries. Wait a few minutes, then try again.";

/** The visitor's address, only on Vercel: elsewhere anyone can write this header themselves. */
async function visitorIp(): Promise<string | null> {
  return process.env.VERCEL ? (await headers()).get("x-real-ip") : null;
}

/** True when this person or network has tried too often. `who` is a user id or an email address. */
export async function tooMany(action: LimitedAction, who: string | null): Promise<boolean> {
  const { each, ip, minutes } = LIMITS[action];
  const db = await getDb();
  const now = new Date();
  const address = await visitorIp();
  const checks = await Promise.all([who ? countTry(db, `${action}:who:${who}`, each, minutes, now) : true, address ? countTry(db, `${action}:ip:${address}`, ip, minutes, now) : true]);
  return checks.includes(false);
}

export const NOT_HUMAN = "We couldn’t confirm you’re not a robot. Reload the page and try again.";

/** Cloudflare Turnstile. Off until TURNSTILE_SECRET_KEY is set; once on, a missing or wrong token is refused. */
export async function passesBotCheck(fd: FormData): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  const response = String(fd.get("cf-turnstile-response") ?? "");
  if (!response) return false;
  try {
    const answer = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response }),
      signal: AbortSignal.timeout(8_000),
    });
    return ((await answer.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
