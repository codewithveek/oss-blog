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

export function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "";
}
