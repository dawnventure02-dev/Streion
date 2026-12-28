import "server-only";
import { and, asc, count, eq, gt, lte } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import { approvedPhotos, approvedReviews } from "./community/service";
import { istDate, lastProofDeadline } from "./event-status";
import { galleryUrl } from "./storage";
import { secondsUntilNextChange, toPublicEvent, type PublicEvent } from "./events";

/*
 * Cached reads for the public pages. None of these ever select a price: prices come only from a
 * separate server-only query used by RegisterSection and Checkout (Step 4).
 * Tags let the admin panel refresh pages after an edit (revalidateTag("events"), Step 9).
 */

export type RegionInfo = typeof schema.regions.$inferSelect;

export async function getRegions(): Promise<RegionInfo[]> {
  "use cache";
  cacheTag("regions");
  cacheLife("days");
  const db = await getDb();
  return db.select().from(schema.regions).orderBy(asc(schema.regions.number));
}

/** Published events with their status as of now. Refreshes when the next status change is due. */
export async function getPublicEvents(): Promise<PublicEvent[]> {
  "use cache";
  cacheTag("events");
  const db = await getDb();
  const { events, regions, postcards } = schema;

  const rows = await db
    .select({
      event: events,
      region: {
        number: regions.number,
        slug: regions.slug,
        name: regions.name,
        color: regions.color,
        tint: regions.tint,
        medalFrontUrl: regions.medalFrontUrl,
      },
      states: regions.states,
      dishes: regions.dishes,
    })
    .from(events)
    .leftJoin(regions, eq(events.regionId, regions.id))
    .where(eq(events.isPublished, true));

  const postcardCounts = await db
    .select({ eventId: postcards.eventId, n: count() })
    .from(postcards)
    .groupBy(postcards.eventId);
  const postcardsFor = new Map(postcardCounts.map((p) => [p.eventId, p.n]));

  const now = new Date();
  cacheLife({ revalidate: secondsUntilNextChange(rows.map((r) => r.event), now) });

  return rows.map(({ event, region, states, dishes }) =>
    toPublicEvent(
      { ...event, region: region?.slug ? region : null, keywords: [...(states ?? []), ...(dishes ?? [])] },
      postcardsFor.get(event.id) ?? 0,
      now,
    ),
  );
}

export type EventDetail = {
  proofDays: number;
  /** Nobody can send proof after this, whatever their start date. */
  lastProofDeadline: Date;
  /** False while the run window is still to come (people can already register and wait for it). */
  runHasStarted: boolean;
  /** Region events only: what the medal carries. */
  medal: { states: string[]; frontText: string; dishes: string[]; backPattern: string; backUrl: string } | null;
  /** Route stops. Postcard stories open after registration, so they are not selected here. */
  stops: { position: number; place: string; state: string }[];
  faq: { question: string; answer: string }[];
};

/** The extra content of one published event's page, or null if there is no such event. */
export async function getEventDetail(slug: string): Promise<EventDetail | null> {
  "use cache";
  cacheTag("events", "regions");
  cacheLife("hours");
  const db = await getDb();
  const { events, regions, postcards, eventFaq } = schema;
  const [row] = await db
    .select({ event: events, region: regions })
    .from(events)
    .leftJoin(regions, eq(events.regionId, regions.id))
    .where(and(eq(events.slug, slug), eq(events.isPublished, true)));
  if (!row) return null;

  const stops = await db
    .select({ position: postcards.position, place: postcards.place, state: postcards.state })
    .from(postcards)
    .where(eq(postcards.eventId, row.event.id))
    .orderBy(asc(postcards.position));
  const faq = await db
    .select({ question: eventFaq.question, answer: eventFaq.answer })
    .from(eventFaq)
    .where(eq(eventFaq.eventId, row.event.id))
    .orderBy(asc(eventFaq.position));

  return {
    proofDays: row.event.proofDays,
    lastProofDeadline: lastProofDeadline(row.event),
    runHasStarted: istDate(new Date()) >= row.event.runWindowStart,
    medal: row.region && {
      states: row.region.states,
      frontText: row.region.frontText,
      dishes: row.region.dishes,
      backPattern: row.region.backPattern,
      backUrl: row.region.medalBackUrl,
    },
    stops,
    faq,
  };
}

export type PublicReview = Omit<Awaited<ReturnType<typeof approvedReviews>>[number], "photoPath"> & { photo: string | null };

/** Approved reviews, newest first. Pages show them once there are REVIEWS_NEEDED. */
export async function getReviews(): Promise<PublicReview[]> {
  "use cache";
  cacheTag("reviews");
  cacheLife("days");
  const rows = await approvedReviews(await getDb());
  return rows.map(({ photoPath, ...r }) => ({ ...r, photo: photoPath && galleryUrl(photoPath) }));
}

export type PublicPhoto = Omit<Awaited<ReturnType<typeof approvedPhotos>>[number], "filePath"> & { src: string };

export async function getPhotos(): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag("gallery");
  cacheLife("days");
  const rows = await approvedPhotos(await getDb());
  return rows.map(({ filePath, ...p }) => ({ ...p, src: galleryUrl(filePath) }));
}

/** Published region stories, in board order. */
export async function getStories() {
  "use cache";
  cacheTag("stories");
  cacheLife("days");
  const db = await getDb();
  const { stories, regions } = schema;
  return db
    .select({ slug: stories.slug, title: stories.title, summary: stories.summary, body: stories.body, region: { number: regions.number, slug: regions.slug, name: regions.name, tint: regions.tint, medalFrontUrl: regions.medalFrontUrl } })
    .from(stories)
    .innerJoin(regions, eq(regions.id, stories.regionId))
    .where(eq(stories.isPublished, true))
    .orderBy(asc(regions.number));
}

export type FaqEntry = { topic: string; question: string; answer: string; isFeatured: boolean };

/** Topic order on the FAQ page (design 07). Topics added later in admin go after these, A to Z. */
export const FAQ_TOPICS = [
  "Getting started",
  "Distance and tracking",
  "Medals and shipping",
  "Payments and refunds",
  "Teams and offices",
  "The collection",
];

const topicRank = (topic: string) => {
  const i = FAQ_TOPICS.indexOf(topic);
  return i === -1 ? FAQ_TOPICS.length : i;
};

/** All questions, by topic (in FAQ_TOPICS order), then by position within the topic. */
export async function getFaq(): Promise<FaqEntry[]> {
  "use cache";
  cacheTag("faq");
  cacheLife("hours");
  const db = await getDb();
  const { faq } = schema;
  const rows = await db
    .select({ topic: faq.topic, position: faq.position, question: faq.question, answer: faq.answer, isFeatured: faq.isFeatured })
    .from(faq)
    .orderBy(asc(faq.topic), asc(faq.position));
  return rows
    .sort((a, b) => topicRank(a.topic) - topicRank(b.topic) || a.topic.localeCompare(b.topic) || a.position - b.position)
    .map((r) => ({ topic: r.topic, question: r.question, answer: r.answer, isFeatured: r.isFeatured }));
}

export type Announcement = { text: string; link?: { label: string; href: string } };

/** The announcement showing now, if any. */
export async function getActiveAnnouncement(): Promise<Announcement | null> {
  "use cache";
  cacheTag("announcements");
  const db = await getDb();
  const { announcements } = schema;
  const now = new Date();
  const [current] = await db
    .select()
    .from(announcements)
    .where(and(lte(announcements.startsAt, now), gt(announcements.endsAt, now)))
    .orderBy(asc(announcements.endsAt))
    .limit(1);
  const untilChange = current ? (current.endsAt.getTime() - now.getTime()) / 1000 : 3600;
  cacheLife({ revalidate: Math.min(3600, Math.max(60, Math.ceil(untilChange))) });
  if (!current) return null;
  return {
    text: current.text,
    link: current.linkLabel && current.linkHref ? { label: current.linkLabel, href: current.linkHref } : undefined,
  };
}
