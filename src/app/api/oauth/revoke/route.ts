import { revokeBySecret } from "@/src/lib/api-access/tokens";
import { OAUTH_CORS_HEADERS } from "@/src/lib/api-access/urls";
import { clientIp, rateLimit, rateLimitResponse } from "@/src/lib/rate-limit";

export const dynamic = "force-dynamic";

/** RFC 7009 token revocation. Always 200, so it reveals nothing about tokens. */
export async function POST(request: Request) {
  const retry = rateLimit(`oauth:revoke:${clientIp(request.headers)}`, { limit: 60, windowMs: 60_000 });
  if (retry) return rateLimitResponse(retry, { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" });
  const type = request.headers.get("content-type") ?? "";
  const params = type.includes("application/json")
    ? new URLSearchParams(Object.entries((await request.json().catch(() => ({}))) ?? {}).map(([k, v]) => [k, String(v)]))
    : new URLSearchParams(await request.text());
  const token = params.get("token");
  if (token && /^ps[tor]_/.test(token)) await revokeBySecret(token);
  return new Response(null, { status: 200, headers: OAUTH_CORS_HEADERS });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}
