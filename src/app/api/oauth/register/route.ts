import { registerClient } from "@/src/lib/api-access/oauth";
import { parseClientRegistration } from "@/src/lib/api-access/oauth-rules";
import { OAUTH_CORS_HEADERS } from "@/src/lib/api-access/urls";
import { clientIp, rateLimit, rateLimitResponse } from "@/src/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Dynamic client registration (RFC 7591) for public clients. Registering
 * grants nothing: the person still signs in and approves the app.
 */
export async function POST(request: Request) {
  const retry = rateLimit(`oauth:register:${clientIp(request.headers)}`, { limit: 20, windowMs: 60 * 60_000 });
  if (retry) return rateLimitResponse(retry, { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" });
  const body = await request.json().catch(() => null);
  const registration = parseClientRegistration(body);
  if ("error" in registration) {
    return Response.json(
      { error: registration.error, error_description: registration.description },
      { status: 400, headers: OAUTH_CORS_HEADERS }
    );
  }
  const client = await registerClient(registration);
  return Response.json(
    {
      client_id: client.client_id,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: client.name,
      client_uri: client.client_uri ?? undefined,
      redirect_uris: client.redirect_uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" } }
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
