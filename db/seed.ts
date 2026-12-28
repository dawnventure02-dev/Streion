import { count, getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT, PgTable } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import {
  ALLOWED_PROOF_DOMAINS,
  ANNOUNCEMENT,
  BOARD_PRICE_PAISE,
  EVENT_ROWS,
  FAQ_ROWS,
  GST_RATE,
  PASS_PRICES,
  PAST_EVENT_SLUGS,
  REGION_ROWS,
  STORIES,
  WEST_EVENT_FAQ,
  WEST_POSTCARDS,
} from "./seed-data";

/** Any Drizzle Postgres database with our schema: postgres-js in scripts, PGlite in tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** ON CONFLICT ... DO UPDATE SET every column to the incoming value, except id and created_at. */
function overwriteAll<T extends PgTable>(table: T): Record<string, SQL> {
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => key !== "id" && key !== "createdAt")
      .map(([key, column]) => [key, sql`excluded.${sql.identifier(column.name)}`]),
  );
}

/**
 * Fill a fresh database with the Step 2 content. Safe to run again: rows are matched on their
 * natural keys (region number, event slug, postcard position...) and updated in place.
 */
export async function seed(db: Db) {
  await db.transaction(async (tx) => {
    const regionRows = await tx
      .insert(schema.regions)
      .values(REGION_ROWS)
      .onConflictDoUpdate({ target: schema.regions.number, set: overwriteAll(schema.regions) })
      .returning({ id: schema.regions.id, slug: schema.regions.slug });
    const regionId = new Map(regionRows.map((r) => [r.slug, r.id]));

    const eventRows = await tx
      .insert(schema.events)
      .values(
        EVENT_ROWS.map((e) => ({
          slug: e.slug,
          type: e.type,
          regionId: e.regionSlug ? regionId.get(e.regionSlug) : null,
          title: e.title,
          story: e.story,
          distancesKm: e.distancesKm,
          activities: e.activities,
          opensAt: e.opensAt,
          registrationClosesAt: e.registrationClosesAt,
          runWindowStart: e.runWindowStart,
          runWindowEnd: e.runWindowEnd,
          returnsLabel: e.returnsLabel ?? null,
          isExclusive: e.isExclusive ?? false,
          isPublished: e.isPublished ?? true,
          isCatchUp: e.isCatchUp ?? false,
        })),
      )
      .onConflictDoUpdate({ target: schema.events.slug, set: overwriteAll(schema.events) })
      .returning({ id: schema.events.id, slug: schema.events.slug });
    const eventId = new Map(eventRows.map((e) => [e.slug, e.id]));
    const westId = eventId.get("west");
    if (!westId) throw new Error("The West event was not created");

    await tx
      .insert(schema.postcards)
      .values(WEST_POSTCARDS.map((p, i) => ({ ...p, eventId: westId, position: i + 1 })))
      .onConflictDoUpdate({
        target: [schema.postcards.eventId, schema.postcards.position],
        set: overwriteAll(schema.postcards),
      });

    await tx
      .insert(schema.eventFaq)
      .values(WEST_EVENT_FAQ.map((q, i) => ({ ...q, eventId: westId, position: i + 1 })))
      .onConflictDoUpdate({
        target: [schema.eventFaq.eventId, schema.eventFaq.position],
        set: overwriteAll(schema.eventFaq),
      });

    const positionInTopic = new Map<string, number>();
    await tx
      .insert(schema.faq)
      .values(
        FAQ_ROWS.map((q) => {
          const position = (positionInTopic.get(q.topic) ?? 0) + 1;
          positionInTopic.set(q.topic, position);
          return { ...q, position, isFeatured: q.isFeatured ?? false };
        }),
      )
      .onConflictDoUpdate({ target: schema.faq.question, set: overwriteAll(schema.faq) });

    await tx
      .insert(schema.stories)
      .values(STORIES.map(({ regionSlug, ...s }) => ({ ...s, regionId: regionId.get(regionSlug), isPublished: true, publishedAt: new Date() })))
      .onConflictDoUpdate({ target: schema.stories.slug, set: overwriteAll(schema.stories) });

    const productRows = EVENT_ROWS.flatMap((e) => {
      const id = eventId.get(e.slug);
      const isActive = !PAST_EVENT_SLUGS.has(e.slug);
      const entry = { eventId: id, kind: "entry" as const, name: `${e.title} entry`, pricePaise: e.entryPaise, gstRate: GST_RATE, isActive };
      return e.tshirtPaise === undefined
        ? [entry]
        : [entry, { eventId: id, kind: "addon_tshirt" as const, name: `${e.title} t-shirt`, pricePaise: e.tshirtPaise, gstRate: GST_RATE, isActive }];
    });
    await tx
      .insert(schema.products)
      .values([
        ...productRows,
        { eventId: null, kind: "board", name: "Sunrise to Starlight board", pricePaise: BOARD_PRICE_PAISE, gstRate: GST_RATE },
        ...PASS_PRICES.map((p) => ({ ...p, eventId: null, gstRate: GST_RATE })),
      ])
      .onConflictDoUpdate({ target: [schema.products.eventId, schema.products.kind], set: overwriteAll(schema.products) });

    await tx
      .insert(schema.allowedProofDomains)
      .values(ALLOWED_PROOF_DOMAINS.map((domain) => ({ domain })))
      .onConflictDoNothing();

    const [{ existing }] = await tx
      .select({ existing: count() })
      .from(schema.announcements)
      .where(sql`${schema.announcements.text} = ${ANNOUNCEMENT.text}`);
    if (existing === 0) await tx.insert(schema.announcements).values(ANNOUNCEMENT);
  });

  return countRows(db);
}

/** Row counts of the seeded tables, for the CLI summary and the tests. */
export async function countRows(db: Db) {
  const tables = {
    regions: schema.regions,
    events: schema.events,
    postcards: schema.postcards,
    event_faq: schema.eventFaq,
    faq: schema.faq,
    stories: schema.stories,
    products: schema.products,
    allowed_proof_domains: schema.allowedProofDomains,
    announcements: schema.announcements,
  };
  const counts: Record<string, number> = {};
  for (const [name, table] of Object.entries(tables)) {
    const [row] = await db.select({ n: count() }).from(table);
    counts[name] = row.n;
  }
  return counts;
}
