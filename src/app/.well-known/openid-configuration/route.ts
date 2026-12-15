import { authorizationServerMetadata, OAUTH_CORS_HEADERS, publicBaseUrl } from "@/src/lib/api-access/urls";

export const dynamic = "force-dynamic";

/**
 * Some MCP clients look for OpenID discovery under the issuer's path, the
 * only form reachable when the blog runs under a base path. Same OAuth
 * metadata; the blog doesn't issue ID tokens.
 */
export function GET(request: Request) {
  return Response.json(authorizationServerMetadata(publicBaseUrl(request)), {
    headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "public, max-age=300" },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
