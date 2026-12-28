"use client";

import { useState, type RefObject } from "react";
import { Icon } from "./Icon";

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
const MAX_BYTES = 10 * 1024 * 1024;

/** A dashed box that opens the file chooser. The form reads the file from `inputRef`. */
export function FilePicker({ label, error, inputRef }: { label: string; error?: string; inputRef: RefObject<HTMLInputElement | null> }) {
  const [name, setName] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-input border-2 border-dashed border-pastel-deep bg-mist px-4 py-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
        <Icon name="upload" size={24} />
        <span className="font-semibold break-all">{name || label}</span>
        <span className="text-caption text-ink-2">JPG, PNG or HEIC, up to 10 MB</span>
        <input ref={inputRef} type="file" accept={IMAGE_TYPES} className="sr-only" onChange={(e) => setName(e.target.files?.[0]?.name ?? "")} />
      </label>
      {error ? <p className="text-caption text-error-ink">{error}</p> : null}
    </div>
  );
}

type Started = { ok: true; path: string; url: string } | { ok: false; error: string };

/** Send one image straight to private storage. Returns its path, or what went wrong. */
export async function uploadImage(file: File | undefined, start: () => Promise<Started>): Promise<{ path: string } | { error: string }> {
  if (!file) return { error: "Choose a file first." };
  if (file.size > MAX_BYTES) return { error: "This file is over 10 MB. Choose a smaller one." };
  try {
    const upload = await start();
    if (!upload.ok) return { error: upload.error };
    const response = await fetch(upload.url, { method: "PUT", body: file, headers: { "Content-Type": file.type || "application/octet-stream" } });
    if (response.ok) return { path: upload.path };
  } catch {
    // Offline, or the link ran out: the same advice covers both.
  }
  return { error: "The upload didn’t finish. Check your connection and try again." };
}
