import { getSettings } from "@/src/lib/queries/settings";
import { OAUTH_CORS_HEADERS, protectedResourceMetadata, publicBaseUrl } from "@/src/lib/api-access/urls";

export const dynamic = "force-dynamic";

/**
 * RFC 9728 metadata for the MCP endpoint: tells AI apps which authorization
 * server (this blog) issues its tokens. Served at the bare path and at the
 * path-suffixed form (/.well-known/oauth-protected-resource/api/mcp).
 */
export async function GET(request: Request) {
  const settings = await getSettings().catch(() => null);
  return Response.json(protectedResourceMetadata(publicBaseUrl(request), settings?.siteName?.value || "Penstack blog"), {
    headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "public, max-age=300" },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
