/** @type {import('next').NextConfig} */

const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const nextConfig = {
  agentRules: false,
  turbopack: {
    root: import.meta.dirname,
  },
  env: {
    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL ||
      (productionUrl ? `https://${productionUrl}` : "http://localhost:3000"),
  },
};

export default nextConfig;
