import { revokeBySecret } from "@/src/lib/api-access/tokens";
import { OAUTH_CORS_HEADERS } from "@/src/lib/api-access/urls";

export const dynamic = "force-dynamic";

/** RFC 7009 token revocation. Always 200, so it reveals nothing about tokens. */
export async function POST(request: Request) {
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
