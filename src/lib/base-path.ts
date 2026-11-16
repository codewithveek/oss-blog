/**
 * Sub-path hosting.
 *
 * Set NEXT_PUBLIC_BASE_PATH (e.g. "/blog") to serve the whole app, pages and
 * API alike, under that path. Next.js prefixes <Link>, router navigation,
 * redirect() and its own assets automatically. Anything else that builds a
 * root-relative URL by hand (fetch, <img src>, metadata images, auth
 * callbacks) must go through withBasePath().
 */

/** "/blog/" → "/blog", "blog" → "/blog", "" or "/" → "". */
export function normalizeBasePath(value: string | undefined | null) {
  const trimmed = (value || "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "";
}

export const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

/** True when `path` already starts with the base path segment. */
export function hasBasePath(path: string, base = basePath) {
  return !!base && (path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`));
}

/**
 * Prefixes a root-relative path with the base path. Absolute URLs, protocol-
 * relative URLs, data/blob URIs, hash links and already-prefixed paths are
 * returned unchanged.
 */
export function withBasePath(path: string, base = basePath) {
  if (!base || !path.startsWith("/") || path.startsWith("//")) return path;
  return hasBasePath(path, base) ? path : `${base}${path}`;
}

/** Removes the base path from a pathname, e.g. for matching app routes. */
export function stripBasePath(pathname: string, base = basePath) {
  if (!hasBasePath(pathname, base)) return pathname;
  return pathname.slice(base.length) || "/";
}
