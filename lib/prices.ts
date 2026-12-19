import "server-only";
import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import type { EntryPrices } from "./registration";

/**
 * Prices to display in an open event's Register section: the only place they appear before checkout.
 * Checkout (Step 6) must read prices again, uncached, and never trust an amount from the browser.
 */
export async function getEntryPrices(slug: string): Promise<EntryPrices | null> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const db = await getDb();
  const { events, products } = schema;
  const rows = await db
    .select({ kind: products.kind, pricePaise: products.pricePaise })
    .from(products)
    .innerJoin(events, eq(products.eventId, events.id))
    .where(and(eq(events.slug, slug), eq(products.isActive, true)));
  const entry = rows.find((r) => r.kind === "entry");
  if (!entry) return null;
  return { entryPaise: entry.pricePaise, tshirtPaise: rows.find((r) => r.kind === "addon_tshirt")?.pricePaise ?? null };
}
