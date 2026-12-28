import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { authMode, supabaseConfig } from "@/lib/auth/config";

/**
 * Files. Two buckets:
 * - "proofs" (private): screenshots and damage photos, shown through links that last a few minutes.
 *   Gallery and review photos wait here too, until they are approved.
 * - "gallery" (public): approved photos only. Location data is stripped before any image is stored.
 *
 * The browser uploads straight to storage with a one-time link, because Vercel caps request bodies at
 * 4.5 MB. Supabase needs SUPABASE_SECRET_KEY; without it (and outside local mode) uploads are off.
 */
export type Bucket = "proofs" | "gallery";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const LINK_SECONDS = 300;

export function uploadsEnabled(): boolean {
  return authMode() === "local" || Boolean(process.env.SUPABASE_SECRET_KEY);
}

function supabase() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!config || !secret) throw new Error("File storage is not configured.");
  return createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
}

/* Local stand-in: files in memory, served by /api/local-files with the same kind of signed links. */
type LocalFile = { data: Buffer; type: string };
const local = ((globalThis as unknown as { streionFiles?: { files: Map<string, LocalFile>; secret: Buffer } }).streionFiles ??= {
  files: new Map(),
  secret: randomBytes(32),
});
const isLocal = () => authMode() === "local";

function sign(action: "put" | "get", key: string, expires: number) {
  return createHmac("sha256", local.secret).update(`${action}:${key}:${expires}`).digest("base64url");
}
function localLink(action: "put" | "get", bucket: Bucket, path: string) {
  const expires = Date.now() + LINK_SECONDS * 1000;
  return `/api/local-files/${bucket}/${path}?expires=${expires}&token=${sign(action, `${bucket}/${path}`, expires)}`;
}
export function localLinkIsValid(action: "put" | "get", key: string, expires: string | null, token: string | null): boolean {
  if (!isLocal() || !expires || !token || Number(expires) < Date.now()) return false;
  const expected = Buffer.from(sign(action, key, Number(expires)));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
export const localFiles = local.files;

/** A one-time address the browser can PUT one file to. */
export async function uploadLink(bucket: Bucket, path: string): Promise<string> {
  if (isLocal()) return localLink("put", bucket, path);
  const { data, error } = await supabase().from(bucket).createSignedUploadUrl(path);
  if (error) throw error;
  return data.signedUrl;
}

export async function readFile(bucket: Bucket, path: string): Promise<Buffer | null> {
  if (isLocal()) return local.files.get(`${bucket}/${path}`)?.data ?? null;
  const { data, error } = await supabase().from(bucket).download(path);
  return error ? null : Buffer.from(await data.arrayBuffer());
}

export async function saveFile(bucket: Bucket, path: string, data: Buffer, type: string): Promise<void> {
  if (isLocal()) {
    local.files.set(`${bucket}/${path}`, { data, type });
    return;
  }
  const { error } = await supabase().from(bucket).upload(path, data, { contentType: type, upsert: true });
  if (error) throw error;
}

export async function removeFiles(bucket: Bucket, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  if (isLocal()) {
    for (const p of paths) local.files.delete(`${bucket}/${p}`);
    return;
  }
  const { error } = await supabase().from(bucket).remove(paths);
  if (error) throw error;
}

/** Move an image between private and public storage. Does nothing if it has already moved. */
export async function moveFile(path: string, to: Bucket): Promise<void> {
  const from: Bucket = to === "gallery" ? "proofs" : "gallery";
  const data = await readFile(from, path);
  if (!data) return;
  await saveFile(to, path, data, "image/jpeg");
  await removeFiles(from, [path]);
}

/** A link to a private file that stops working after five minutes. */
export async function privateLink(path: string): Promise<string | null> {
  if (path === "deleted") return null;
  if (isLocal()) return localLink("get", "proofs", path);
  const { data, error } = await supabase().from("proofs").createSignedUrl(path, LINK_SECONDS);
  return error ? null : data.signedUrl;
}

/** The permanent address of a public gallery photo. */
export function galleryUrl(path: string): string {
  if (isLocal()) return `/api/local-files/gallery/${path}`;
  return `${supabaseConfig()!.url}/storage/v1/object/public/gallery/${path}`;
}
