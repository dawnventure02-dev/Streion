"use server";

import { refresh } from "next/cache";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import type { FieldErrors } from "@/lib/checkout-rules";
import { TOO_MANY, tooMany } from "@/lib/guard";
import { parseDistance, parseProofLink } from "@/lib/proofs/rules";
import { ProofError, submitProof, type ProofInput } from "@/lib/proofs/service";
import { removeFiles, uploadsEnabled } from "@/lib/storage";
import { acceptUpload, ImageError, newUpload } from "@/lib/storage/images";

export type ProofState = { ok: boolean; message?: string; errors?: FieldErrors; values?: Record<string, string>; sentAt?: number } | null;

const UUID = /^[0-9a-f-]{36}$/i;

/** A one-time address for the browser to send one image to. */
export async function startUpload(): Promise<{ ok: true; path: string; url: string } | { ok: false; error: string }> {
  const user = await requireUser("/dashboard/proof");
  if (!uploadsEnabled()) return { ok: false, error: "Uploads aren’t available right now. Paste an activity link instead." };
  if (await tooMany("upload", user.id)) return { ok: false, error: TOO_MANY };
  return { ok: true, ...(await newUpload(user.id)) };
}

export async function sendProof(registrationId: string, _prev: ProofState, fd: FormData): Promise<ProofState> {
  const user = await requireUser("/dashboard/proof");
  const get = (name: string) => String(fd.get(name) ?? "").trim();
  const values = { url: get("url"), distance: get("distance"), date: get("date") };
  const errors: FieldErrors = {};
  const db = await getDb();
  const isLink = get("kind") !== "screenshot";

  const claimedDistanceKm = parseDistance(values.distance);
  if (claimedDistanceKm === null) errors.distance = "Enter the distance your app shows, like 10.2.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) errors.date = "Choose the date of your activity.";
  let url = "";
  if (isLink) {
    const domains = (await db.select({ domain: schema.allowedProofDomains.domain }).from(schema.allowedProofDomains)).map((d) => d.domain);
    const link = parseProofLink(values.url, domains);
    if (link.ok) url = link.url;
    else errors.url = link.error;
  }
  if (Object.keys(errors).length || claimedDistanceKm === null) return { ok: false, errors, values };
  if (!UUID.test(String(registrationId))) return { ok: false, message: "We couldn’t find this registration.", values };
  if (await tooMany("proof", user.id)) return { ok: false, message: TOO_MANY, values };

  let filePath: string | null = null;
  try {
    const common = { claimedDistanceKm, activityDate: values.date };
    let input: ProofInput;
    if (isLink) input = { ...common, kind: "link", url };
    else {
      filePath = await acceptUpload(user.id, get("path"), "proofs");
      input = { ...common, kind: "screenshot", filePath };
    }
    await submitProof(db, user.id, registrationId, input, new Date());
  } catch (e) {
    if (filePath) await removeFiles("proofs", [filePath]); // not used after all
    if (e instanceof ImageError) return { ok: false, errors: { file: e.message }, values };
    if (e instanceof ProofError) return { ok: false, message: e.message, values };
    throw e;
  }
  refresh();
  return { ok: true, message: "Sent. Add another activity if your distance is split across several.", sentAt: Date.now() };
}
