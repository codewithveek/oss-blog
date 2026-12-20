/** @type {import('next').NextConfig} */

const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

// Serve the whole app under a sub-path, e.g. NEXT_PUBLIC_BASE_PATH=/blog.
// Kept in sync with normalizeBasePath() in src/lib/base-path.ts.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "")
  .trim()
  .replace(/^\/+|\/+$/g, "");

const nextConfig = {
  agentRules: false,
  basePath: basePath ? `/${basePath}` : "",
  // The cover generator reads its bundled fonts from disk at runtime.
  outputFileTracingIncludes: {
    "/api/og": ["./src/app/api/og/fonts/**"],
  },
  turbopack: {
    root: import.meta.dirname,
  },
  // Markdown versions of pages for AI agents (see src/app/api/markdown).
  // beforeFiles so they win over the [...paths] catch-all page.
  async rewrites() {
    return {
      beforeFiles: [
        // /careers/my-post.md, /articles.md, /index.md
        {
          source: "/:path((?!api/|_next/).+)\\.md",
          destination: "/api/markdown/:path",
        },
        // Same pages at their normal URL when the client asks for Markdown.
        {
          source: "/",
          has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
          destination: "/api/markdown",
        },
        {
          // Paths without a dot only, so static files are never rewritten.
          source: "/:path((?!api/|_next/)[^.]+)",
          has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
          destination: "/api/markdown/:path",
        },
      ],
    };
  },
  // The OAuth consent screen must never be framed, so another site can't
  // trick someone into clicking "Allow access" (clickjacking).
  async headers() {
    return [
      {
        source: "/oauth/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          // same-origin, not no-referrer: no-referrer makes the consent form send
          // "Origin: null", which the authorize endpoint refuses.
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
  env: {
    // Origin only (no path); the base path is appended by getSiteUrl().
    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL ||
      (productionUrl ? `https://${productionUrl}` : "http://localhost:3000"),
  },
};

export default nextConfig;
