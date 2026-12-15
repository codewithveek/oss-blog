/** Lifetimes of what the authorization server hands out. */
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
export const AUTHORIZATION_CODE_TTL_SECONDS = 10 * 60;

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Schemes that could run code or read local data if used as a redirect. */
const BLOCKED_SCHEMES = new Set(["javascript:", "data:", "file:", "vbscript:", "blob:", "about:", "ftp:", "ws:", "wss:"]);

/**
 * Where an app may ask to be sent back to: https anywhere, http only on this
 * machine (desktop apps and CLIs listen on localhost), or an app's own
 * scheme such as cursor://. No fragments, per OAuth 2.1.
 */
export function isAllowedRedirectUri(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 500) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.hash || value.includes("#")) return false;
  if (url.protocol === "https:") return !!url.hostname;
  if (url.protocol === "http:") return LOOPBACK_HOSTS.has(url.hostname);
  return !BLOCKED_SCHEMES.has(url.protocol) && /^[a-z][a-z0-9+.-]*:$/.test(url.protocol);
}

/**
 * Redirects must match a registered one exactly, except that the port of a
 * loopback address may differ: native apps pick a free port each time
 * (RFC 8252 section 7.3).
 */
export function redirectUriMatches(requested: string, registered: readonly string[]) {
  if (registered.includes(requested)) return true;
  let target: URL;
  try {
    target = new URL(requested);
  } catch {
    return false;
  }
  if (target.protocol !== "http:" || !LOOPBACK_HOSTS.has(target.hostname)) return false;
  return registered.some((candidate) => {
    try {
      const url = new URL(candidate);
      return (
        url.protocol === "http:" &&
        url.hostname === target.hostname &&
        url.pathname === target.pathname &&
        url.search === target.search
      );
    } catch {
      return false;
    }
  });
}

export type ClientRegistration = { name: string; redirect_uris: string[]; client_uri: string | null };

/**
 * Checks a dynamic client registration request (RFC 7591). Only public
 * clients are supported: apps prove themselves with PKCE, not a secret.
 */
export function parseClientRegistration(body: unknown): ClientRegistration | { error: string; description: string } {
  if (!body || typeof body !== "object") {
    return { error: "invalid_client_metadata", description: "Expected a JSON object" };
  }
  const input = body as Record<string, unknown>;
  const uris = input.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || uris.length > 10) {
    return { error: "invalid_redirect_uri", description: "Give between one and ten redirect_uris" };
  }
  if (!uris.every(isAllowedRedirectUri)) {
    return {
      error: "invalid_redirect_uri",
      description: "Redirect URIs must be https, http on localhost, or an app scheme, without a fragment",
    };
  }
  const grantTypes = input.grant_types;
  if (
    grantTypes !== undefined &&
    (!Array.isArray(grantTypes) || grantTypes.some((type) => type !== "authorization_code" && type !== "refresh_token"))
  ) {
    return { error: "invalid_client_metadata", description: "Only authorization_code and refresh_token are supported" };
  }
  const authMethod = input.token_endpoint_auth_method;
  if (authMethod !== undefined && authMethod !== "none") {
    return { error: "invalid_client_metadata", description: "Only public clients (token_endpoint_auth_method none) are supported" };
  }
  const name = typeof input.client_name === "string" && input.client_name.trim() ? input.client_name.trim().slice(0, 200) : "Unnamed app";
  const clientUri =
    typeof input.client_uri === "string" && /^https:\/\//.test(input.client_uri) && input.client_uri.length <= 500
      ? input.client_uri
      : null;
  return { name, redirect_uris: [...new Set(uris as string[])], client_uri: clientUri };
}

/** The same address with or without a trailing slash counts as the same resource. */
export function sameResource(a: string, b: string) {
  return a.replace(/\/+$/, "") === b.replace(/\/+$/, "");
}
