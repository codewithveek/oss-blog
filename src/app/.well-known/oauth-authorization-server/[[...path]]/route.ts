import { authorizationServerMetadata, OAUTH_CORS_HEADERS, publicBaseUrl } from "@/src/lib/api-access/urls";

export const dynamic = "force-dynamic";

/** RFC 8414 authorization server metadata. The blog is its own issuer. */
export function GET(request: Request) {
  return Response.json(authorizationServerMetadata(publicBaseUrl(request)), {
    headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "public, max-age=300" },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
