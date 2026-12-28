import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const isDev = process.env.NODE_ENV === "development";
const storage = supabase ? supabase.origin : "";
const RAZORPAY = "https://checkout.razorpay.com https://api.razorpay.com";
const TURNSTILE = "https://challenges.cloudflare.com";

/*
 * Pages are prerendered, so scripts can't carry a per-request nonce; inline scripts stay allowed and
 * every other source is listed. Razorpay opens its payment window from its own addresses.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${RAZORPAY} ${TURNSTILE}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://*.razorpay.com ${storage}`,
  "font-src 'self'",
  `connect-src 'self' ${storage} https://*.razorpay.com${isDev ? " ws:" : ""}`,
  `frame-src ${RAZORPAY} ${TURNSTILE}`,
  `form-action 'self' ${storage} https://accounts.google.com https://api.razorpay.com`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/(.*)", headers: SECURITY_HEADERS }],
  // Approved gallery photos come from Supabase Storage.
  images: {
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/object/public/gallery/**" }] : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (the local in-memory database) loads a WebAssembly Postgres; keep it out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "heic-convert", "@react-pdf/renderer"],
  // Fonts and medal art read from disk by the PDF and share-picture routes: tell the deploy to ship them with it.
  outputFileTracingIncludes: {
    "/api/documents/[kind]/[id]": ["./lib/pdf/fonts/*.ttf", "./public/medals/medal-*-front.svg"],
    "/events/[slug]/opengraph-image": ["./lib/pdf/fonts/DMSans-*.ttf", "./public/medals/medal-*-front.svg"],
    "/opengraph-image": ["./lib/pdf/fonts/DMSans-*.ttf", "./public/medals/board-complete.svg"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
