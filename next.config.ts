import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next 16's caching model. Every read in this app is left uncached and
  // wrapped in a <Suspense> boundary, so the publish toggle is re-read from
  // the database on each request. Note that with this on, `dynamic`,
  // `revalidate`, `fetchCache` and `runtime` segment configs are removed —
  // adding them is a build error.
  cacheComponents: true,

  // Switched off deliberately. Partial prefetching caches a per-route "app
  // shell" on the client; for a board whose whole point is that revealing is
  // instant and irreversible in effect, we would rather every navigation
  // fetch the real thing. The pages here are small enough that it costs
  // nothing noticeable.
  partialPrefetching: false,

  poweredByHeader: false,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
