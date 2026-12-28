"use server";

import { refresh } from "next/cache";
import { refreshTags } from "@/lib/refresh-tags";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { parsePhoto, parseReview } from "@/lib/community/rules";
import { deleteShared, submitPhoto, submitReview } from "@/lib/community/service";
import { removeFiles } from "@/lib/storage";
import { acceptUpload, ImageError } from "@/lib/storage/images";
import type { SaveState } from "./actions";

/** Reviews and gallery photos. Images stay in private storage until an admin approves them. */

const UUID = /^[0-9a-f-]{36}$/i;
const HOME = "/dashboard/share";
const read = (fd: FormData) => (name: string) => String(fd.get(name) ?? "");
const typed = (fd: FormData) => Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));

/** Runs `save` with the cleaned image, and deletes the image if nothing was saved. */
async function withImage(userId: string, uploaded: string, save: (path: string) => Promise<string | null>): Promise<{ error?: string; message?: string }> {
  try {
    const path = await acceptUpload(userId, uploaded, "proofs");
    const message = await save(path);
    if (message) await removeFiles("proofs", [path]);
    return message ? { message } : {};
  } catch (e) {
    if (e instanceof ImageError) return { error: e.message };
    throw e;
  }
}

export async function sendReview(registrationId: string, fd: FormData): Promise<SaveState> {
  const user = await requireUser(HOME);
  const values = typed(fd);
  const parsed = parseReview(read(fd));
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values };
  if (!UUID.test(String(registrationId))) return { ok: false, message: "We couldn’t find this run.", values };
  const db = await getDb();
  const save = async (path: string | null) => ((await submitReview(db, user.id, registrationId, parsed.value, path)) ? null : "You can review each finished run once.");
  const uploaded = read(fd)("path");
  const result: { error?: string; message?: string } = uploaded ? await withImage(user.id, uploaded, save) : { message: (await save(null)) ?? undefined };
  if (result.error || result.message) return { ok: false, errors: result.error ? { file: result.error } : undefined, message: result.message, values };
  refresh();
  return { ok: true };
}

export async function sendPhoto(fd: FormData): Promise<SaveState> {
  const user = await requireUser(HOME);
  const values = typed(fd);
  const parsed = parsePhoto(read(fd));
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values };
  const db = await getDb();
  const result = await withImage(user.id, read(fd)("path"), async (path) => {
    const saved = await submitPhoto(db, user.id, parsed.value, path);
    return saved === "saved" ? null : saved === "too_many" ? "Ten of your photos are waiting for us already. Please try again later." : "You can share photos once you’ve finished a run.";
  });
  if (result.error || result.message) return { ok: false, errors: result.error ? { file: result.error } : undefined, message: result.message, values };
  refreshTags("gallery"); // sharing turns the gallery setting on, which shows earlier approved photos again
  refresh();
  return { ok: true, message: "Thank you. We’ll check it and add it to the gallery." };
}

export async function takeDown(kind: "review" | "photo", id: string): Promise<void> {
  const user = await requireUser(HOME);
  if (!UUID.test(String(id))) return;
  const path = await deleteShared(await getDb(), user.id, kind === "review" ? "review" : "photo", id);
  if (path) {
    await removeFiles("proofs", [path]);
    await removeFiles("gallery", [path]);
  }
  refreshTags(kind === "review" ? "reviews" : "gallery");
  refresh();
}
