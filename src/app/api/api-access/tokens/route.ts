import { NextResponse } from "next/server";
import { parseScopes } from "@/src/lib/api-access/scopes";
import { withConnectingUser } from "@/src/lib/api-access/session";
import { issueToken, listPersonalTokens } from "@/src/lib/api-access/tokens";
import { clientIp, rateLimit } from "@/src/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_TOKENS = 25;
const EXPIRY_DAYS = [30, 90, 365] as const;

/** Creates a personal key. The secret is in this response only; it's never shown again. */
export async function POST(request: Request) {
  return withConnectingUser(async (user) => {
    const retry = rateLimit(`api-access:create:${user.auth_id}:${clientIp(request.headers)}`, { limit: 10, windowMs: 60 * 60_000 });
    if (retry) return NextResponse.json({ error: "Too many keys created recently. Try again later." }, { status: 429, headers: { "Retry-After": String(retry) } });
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100) return NextResponse.json({ error: "Give the key a name (up to 100 characters)." }, { status: 400 });
    const scopes = parseScopes(body?.scope);
    if (!scopes.length) return NextResponse.json({ error: "Choose what the key may do." }, { status: 400 });
    const days = body?.expiresInDays;
    if (days !== null && !EXPIRY_DAYS.includes(days)) {
      return NextResponse.json({ error: "Choose when the key expires." }, { status: 400 });
    }
    if ((await listPersonalTokens(user.auth_id)).length >= MAX_TOKENS) {
      return NextResponse.json({ error: `You can have up to ${MAX_TOKENS} keys. Revoke one you no longer use.` }, { status: 400 });
    }

    const { id, secret } = await issueToken({
      userId: user.auth_id,
      name,
      scopes,
      kind: "personal",
      expiresAt: days ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null,
    });
    return NextResponse.json({ id, token: secret }, { status: 201, headers: { "Cache-Control": "no-store" } });
  });
}
