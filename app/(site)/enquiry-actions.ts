"use server";

import { getDb, schema } from "@/db";
import { siteOrigin } from "@/lib/auth";
import type { FieldErrors } from "@/lib/checkout-rules";
import { parseContact, parseTeam } from "@/lib/community/rules";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { NOT_HUMAN, passesBotCheck, TOO_MANY, tooMany } from "@/lib/guard";
import { supportEmail } from "@/lib/support";

export type EnquiryState = { ok: boolean; message?: string; errors?: FieldErrors; values?: Record<string, string> } | null;

const read = (fd: FormData) => (name: string) => String(fd.get(name) ?? "");
const typed = (fd: FormData) => Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));

/** Messages are saved for the admin panel; the team also gets an email that one is waiting. */
async function tellTeam(from: string) {
  const inbox = supportEmail();
  if (inbox) await sendEmail(inbox, messages.enquiry(await siteOrigin(), from));
}

async function refuse(fd: FormData, email: string): Promise<string | null> {
  if (!(await passesBotCheck(fd))) return NOT_HUMAN;
  return (await tooMany("enquiry", email)) ? TOO_MANY : null;
}

export async function sendContact(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  const parsed = parseContact(read(fd));
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values: typed(fd) };
  const refusal = await refuse(fd, parsed.value.email);
  if (refusal) return { ok: false, message: refusal, values: typed(fd) };
  await (await getDb()).insert(schema.contactMessages).values(parsed.value);
  await tellTeam("the Contact page");
  return { ok: true, message: "Thank you. We’ll reply by email." };
}

export async function sendTeamEnquiry(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  const parsed = parseTeam(read(fd));
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values: typed(fd) };
  const refusal = await refuse(fd, parsed.value.email);
  if (refusal) return { ok: false, message: refusal, values: typed(fd) };
  await (await getDb()).insert(schema.teamEnquiries).values(parsed.value);
  await tellTeam("the Teams page");
  return { ok: true, message: "Thank you. We’ll email you about dates and group sizes." };
}
