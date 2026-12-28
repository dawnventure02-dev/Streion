import "server-only";
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";

export type Tag = "events" | "products" | "announcements" | "gallery" | "reviews";

/**
 * Clears cached pages after a change. Call it once the change is saved, from a server action.
 *
 * Next.js dates a cached page by when it was stored, not by when it read the data. A page that was being
 * built while the change was saved can therefore be stored just after the clear, look fresh, and hide an
 * approval (or keep a deleted photo listed) for up to a day. The second clear removes such a page.
 */
export function refreshTags(...tags: Tag[]) {
  for (const tag of tags) updateTag(tag);
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    for (const tag of tags) revalidateTag(tag, { expire: 0 });
  });
}
