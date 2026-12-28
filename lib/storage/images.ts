import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_UPLOAD_BYTES, readFile, removeFiles, saveFile, uploadLink, type Bucket } from ".";

export class ImageError extends Error {}

const INCOMING = "incoming";
const NOT_AN_IMAGE = "We couldn’t read this file. Upload a JPG, PNG or HEIC image.";

/** Where one runner's upload may go. The path carries their id, so nobody can claim someone else's file. */
export async function newUpload(userId: string): Promise<{ path: string; url: string }> {
  const path = `${INCOMING}/${userId}/${randomUUID()}`;
  return { path, url: await uploadLink("proofs", path) };
}

/** HEIC and HEIF files are ISO media files whose brand says so (bytes 4 to 12). */
export function isHeic(data: Buffer): boolean {
  return data.toString("latin1", 4, 8) === "ftyp" && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(data.toString("latin1", 8, 12));
}

/** Any accepted image as a JPEG: right way up, at most 2400 px, and with location and camera data removed. */
export async function toCleanJpeg(data: Buffer): Promise<Buffer> {
  try {
    let source = data;
    if (isHeic(data)) {
      const { default: convert } = await import("heic-convert");
      source = Buffer.from(await convert({ buffer: data as unknown as ArrayBufferLike, format: "JPEG", quality: 0.9 }));
    }
    const image = sharp(source, { limitInputPixels: 60_000_000, failOn: "error" });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new ImageError(NOT_AN_IMAGE);
    return await image.rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  } catch (e) {
    if (e instanceof ImageError) throw e;
    throw new ImageError(NOT_AN_IMAGE);
  }
}

/** Check a finished upload, store the clean copy, and delete the original. Returns the new path. */
export async function acceptUpload(userId: string, uploadedPath: string, bucket: Bucket): Promise<string> {
  if (!new RegExp(`^${INCOMING}/${userId}/[0-9a-f-]{36}$`).test(uploadedPath)) throw new ImageError("Please choose the file again.");
  const original = await readFile("proofs", uploadedPath);
  if (!original) throw new ImageError("The upload didn’t finish. Please choose the file again.");
  try {
    if (original.length > MAX_UPLOAD_BYTES) throw new ImageError("This file is over 10 MB. Choose a smaller one.");
    const path = `${userId}/${randomUUID()}.jpg`;
    await saveFile(bucket, path, await toCleanJpeg(original), "image/jpeg");
    return path;
  } finally {
    await removeFiles("proofs", [uploadedPath]);
  }
}
