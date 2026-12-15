import { NextResponse } from "next/server";
import { withConnectingUser } from "@/src/lib/api-access/session";
import { revokeClientTokens } from "@/src/lib/api-access/tokens";

export const dynamic = "force-dynamic";

/** Disconnects an app: its access and refresh tokens stop working at once. */
export async function DELETE(_request: Request, props: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await props.params;
  return withConnectingUser(async (user) => {
    const revoked = await revokeClientTokens(user.auth_id, clientId);
    if (!revoked) return NextResponse.json({ error: "That app isn't connected" }, { status: 404 });
    return NextResponse.json({ message: "App disconnected" });
  });
}
