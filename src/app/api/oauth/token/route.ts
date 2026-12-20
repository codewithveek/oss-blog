import { exchangeAuthorizationCode, OAuthError, refreshAccessToken } from "@/src/lib/api-access/oauth";
import { sameResource } from "@/src/lib/api-access/oauth-rules";
import { mcpUrl, OAUTH_CORS_HEADERS, publicBaseUrl } from "@/src/lib/api-access/urls";
import { clientIp, rateLimit, rateLimitResponse } from "@/src/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store", Pragma: "no-cache" };

function oauthError(code: string, description: string, status = 400) {
  return Response.json({ error: code, error_description: description }, { status, headers: NO_STORE });
}

/** Token requests are form-encoded per the spec; JSON is accepted too. */
async function readParams(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    return new URLSearchParams(Object.entries(body ?? {}).map(([key, value]) => [key, String(value)]));
  }
  return new URLSearchParams(await request.text());
}

/** OAuth 2.1 token endpoint: authorization_code (with PKCE) and refresh_token. */
export async function POST(request: Request) {
  const retry = rateLimit(`oauth:token:${clientIp(request.headers)}`, { limit: 60, windowMs: 60_000 });
  if (retry) return rateLimitResponse(retry, NO_STORE);
  const params = await readParams(request);
  const clientId = params.get("client_id") ?? "";
  if (!clientId) return oauthError("invalid_client", "client_id is required", 401);

  const resource = params.get("resource");
  if (resource && !sameResource(resource, mcpUrl(publicBaseUrl(request)))) {
    return oauthError("invalid_target", "Tokens are only issued for this blog's MCP endpoint");
  }

  try {
    switch (params.get("grant_type")) {
      case "authorization_code": {
        const code = params.get("code");
        const redirectUri = params.get("redirect_uri");
        if (!code || !redirectUri) return oauthError("invalid_request", "code and redirect_uri are required");
        const tokens = await exchangeAuthorizationCode({
          code,
          clientId,
          redirectUri,
          codeVerifier: params.get("code_verifier"),
          resource,
        });
        return Response.json(tokens, { headers: NO_STORE });
      }
      case "refresh_token": {
        const refreshToken = params.get("refresh_token");
        if (!refreshToken) return oauthError("invalid_request", "refresh_token is required");
        const tokens = await refreshAccessToken({ refreshToken, clientId, scope: params.get("scope") ?? undefined });
        return Response.json(tokens, { headers: NO_STORE });
      }
      default:
        return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token");
    }
  } catch (error) {
    if (error instanceof OAuthError) {
      return oauthError(error.code, error.message, error.code === "invalid_client" ? 401 : 400);
    }
    console.error("OAuth token error:", error);
    return oauthError("server_error", "Something went wrong", 500);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
