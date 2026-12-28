import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  // Preview deployments must stay out of search results.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/checkout", "/api/", "/auth/", "/dev/", "/styleguide"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
