import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (the local in-memory database) loads a WebAssembly Postgres; keep it out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "heic-convert"],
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
