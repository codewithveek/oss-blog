import { basePath, hasBasePath } from "@/src/lib/base-path";
export function cleanUrl(...paths: (string | undefined)[]) {
  return paths
    .map((path) =>
      (path || "")
        .trim()
        .replace(/^\/+|\/+$/g, "")
        .replace(/\/+/g, "/")
    )
    .filter(Boolean)
    .join("/");
}

export function resolveUrl(baseUrl: string, ...paths: (string | undefined)[]) {
  const trimmedBase = baseUrl.trim().replace(/\/+$/, "");
  const base = /^https?:\/\//.test(trimmedBase)
    ? trimmedBase
    : `https://${trimmedBase}`;
  const path = cleanUrl(...paths);
  return path ? `${base}/${path}` : base;
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function getBaseUrl(url: string): string {
  try {
    const { protocol, host } = new URL(url);
    return `${protocol}//${host}`;
  } catch {
    throw new Error("Invalid URL provided");
  }
}

/**
 * Public URL of the blog: the configured site origin plus the base path, with
 * no trailing slash. NEXT_PUBLIC_SITE_URL is the origin, e.g.
 * https://example.com; with NEXT_PUBLIC_BASE_PATH=/blog this returns
 * https://example.com/blog.
 */
export function getSiteUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (!configured) return basePath;
  const origin = configured.replace(/\/+$/, "");
  // Tolerate a site URL that already includes the base path.
  return hasBasePath(new URL(origin).pathname) ? origin : `${origin}${basePath}`;
}
