import { createMcpHandler } from "@modelcontextprotocol/server";
import type { ApiActor } from "@/src/lib/api-access/scopes";
import { verifyAccessToken } from "@/src/lib/api-access/tokens";
import { bearerChallenge, mcpUrl, OAUTH_CORS_HEADERS, publicBaseUrl } from "@/src/lib/api-access/urls";
import { clientIp, rateLimit, rateLimitResponse } from "@/src/lib/rate-limit";
import { createBlogMcpServer } from "@/src/lib/mcp/server";

export const dynamic = "force-dynamic";
// The MCP SDK, the database driver and node:crypto need Node.
export const runtime = "nodejs";

/**
 * The blog's MCP endpoint (Streamable HTTP, stateless). AI apps connect here
 * with a bearer token: a personal key from the dashboard, or an access token
 * from the blog's OAuth flow, which clients discover from the 401 challenge.
 */
const handler = createMcpHandler(
  ({ authInfo }) => {
    const { actor, baseUrl } = authInfo!.extra as { actor: ApiActor; baseUrl: string };
    return createBlogMcpServer({ actor, baseUrl });
  },
  {
    onerror: (error) => console.error("MCP error:", error),
  }
);

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(OAUTH_CORS_HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function unauthorized(baseUrl: string, message: string, invalidToken: boolean) {
  return withCors(
    Response.json(
      { error: invalidToken ? "invalid_token" : "unauthorized", error_description: message },
      {
        status: 401,
        headers: { "WWW-Authenticate": bearerChallenge(baseUrl, invalidToken ? "invalid_token" : undefined) },
      }
    )
  );
}

async function serve(request: Request) {
  const baseUrl = publicBaseUrl(request);
  const ip = clientIp(request.headers);
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) return unauthorized(baseUrl, "Sign in to connect to this blog.", false);

  // Cap by IP before verifying, and by token after, to limit brute force and abuse.
  const ipRetry = rateLimit(`mcp:ip:${ip}`, { limit: 120, windowMs: 60_000 });
  if (ipRetry) return withCors(rateLimitResponse(ipRetry, OAUTH_CORS_HEADERS));

  const actor = await verifyAccessToken(match[1]);
  if (!actor) return unauthorized(baseUrl, "The token is invalid, expired or revoked.", true);
  const tokenRetry = rateLimit(`mcp:token:${actor.tokenId}`, { limit: 300, windowMs: 60_000 });
  if (tokenRetry) return withCors(rateLimitResponse(tokenRetry, OAUTH_CORS_HEADERS));

  const response = await handler.fetch(request, {
    authInfo: {
      token: match[1],
      clientId: actor.clientId ?? `personal:${actor.tokenId}`,
      scopes: actor.scopes,
      expiresAt: actor.expiresAt ? Math.floor(actor.expiresAt.getTime() / 1000) : undefined,
      resource: new URL(mcpUrl(baseUrl)),
      extra: { actor, baseUrl },
    },
  });
  return withCors(response);
}

export const POST = serve;
export const GET = serve;
export const DELETE = serve;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
