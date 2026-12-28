import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  // Approved gallery photos come from Supabase Storage.
  images: {
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/object/public/gallery/**" }] : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (the local in-memory database) loads a WebAssembly Postgres; keep it out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "heic-convert", "@react-pdf/renderer"],
  // Fonts and medal art read from disk by the PDF route: tell the deploy to ship them with it.
  outputFileTracingIncludes: { "/api/documents/[kind]/[id]": ["./lib/pdf/fonts/*.ttf", "./public/medals/medal-*-front.svg"] },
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
