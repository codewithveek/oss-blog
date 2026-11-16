import { withBasePath } from "../base-path";

/**
 * Where to send someone after signing in. Only same-site destinations are
 * allowed, so a crafted ?callbackUrl= can't bounce people to another site.
 */
export function getSafeCallbackUrl(value: string | null | undefined, origin?: string) {
  const fallback = withBasePath("/");
  if (!value) return fallback;
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) {
    return withBasePath(value);
  }
  try {
    const url = new URL(value);
    if (origin && url.origin === origin) return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    // Not a URL; fall through.
  }
  return fallback;
}
