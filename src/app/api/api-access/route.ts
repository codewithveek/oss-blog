import { NextResponse } from "next/server";
import { withConnectingUser } from "@/src/lib/api-access/session";
import { listConnectedApps, listPersonalTokens } from "@/src/lib/api-access/tokens";

export const dynamic = "force-dynamic";

/** The signed-in user's personal keys and connected apps. */
export async function GET() {
  return withConnectingUser(async (user) => {
    const [tokens, apps] = await Promise.all([listPersonalTokens(user.auth_id), listConnectedApps(user.auth_id)]);
    return NextResponse.json({ tokens, apps });
  });
}
