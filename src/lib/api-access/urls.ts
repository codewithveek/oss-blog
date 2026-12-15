import { basePath } from "@/src/lib/base-path";
import { API_SCOPES } from "./scopes";

/**
 * The blog's public address as the caller reached it, base path included
 * (e.g. https://example.com/blog). OAuth metadata has to name the exact
 * host the client used, so this follows the request (and a proxy's
 * forwarded headers) rather than a configured URL.
 */
export function publicBaseUrl(request: Request, base = basePath) {
  return publicBaseUrlFromHeaders(request.headers, new URL(request.url), base);
}

/** The same, for server components, which only see the request headers. */
export function publicBaseUrlFromHeaders(headers: Headers, fallback?: URL, base = basePath) {
  const host = headers.get("x-forwarded-host")?.split(",")[0].trim() || headers.get("host") || fallback?.host || "localhost";
  const forwardedProto = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : fallback
        ? fallback.protocol.replace(":", "")
        : /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
          ? "http"
          : "https";
  return `${proto}://${host}${base}`;
}

export const mcpUrl = (baseUrl: string) => `${baseUrl}/api/mcp`;
export const protectedResourceMetadataUrl = (baseUrl: string) => `${baseUrl}/.well-known/oauth-protected-resource`;

/** RFC 9728 protected resource metadata for the MCP endpoint. */
export function protectedResourceMetadata(baseUrl: string, siteName: string) {
  return {
    resource: mcpUrl(baseUrl),
    authorization_servers: [baseUrl],
    scopes_supported: [...API_SCOPES],
    bearer_methods_supported: ["header"],
    resource_name: siteName,
    resource_documentation: `${baseUrl}/dashboard/ai`,
  };
}

/** RFC 8414 authorization server metadata. The issuer is the blog itself. */
export function authorizationServerMetadata(baseUrl: string) {
  return {
    issuer: baseUrl,
    authorization_endpoint: `${baseUrl}/oauth/authorize`,
    token_endpoint: `${baseUrl}/api/oauth/token`,
    registration_endpoint: `${baseUrl}/api/oauth/register`,
    revocation_endpoint: `${baseUrl}/api/oauth/revoke`,
    scopes_supported: [...API_SCOPES],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    client_id_metadata_document_supported: false,
  };
}

/** The 401 challenge that tells MCP clients where to start signing in. */
export function bearerChallenge(baseUrl: string, error?: "invalid_token" | "insufficient_scope", scope?: string) {
  const parts = [`resource_metadata="${protectedResourceMetadataUrl(baseUrl)}"`];
  if (error) parts.push(`error="${error}"`);
  if (scope) parts.push(`scope="${scope}"`);
  return `Bearer ${parts.join(", ")}`;
}

/** Discovery and token endpoints are called from browsers on other origins (e.g. web MCP clients). */
export const OAUTH_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
} as const;
