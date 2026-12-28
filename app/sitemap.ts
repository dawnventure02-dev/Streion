import type { MetadataRoute } from "next";
import { getPublicEvents, getStories } from "@/lib/queries";
import { SITE_URL } from "@/lib/site-url";

const PAGES = ["", "/events", "/collection", "/how-it-works", "/passes", "/gallery", "/reviews", "/stories", "/faq", "/teams", "/about", "/contact", "/terms", "/privacy", "/shipping-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, stories] = await Promise.all([getPublicEvents(), getStories()]);
  return [...PAGES, ...events.map((e) => `/events/${e.slug}`), ...stories.map((s) => `/stories/${s.slug}`)].map((path) => ({ url: `${SITE_URL}${path || "/"}` }));
}
