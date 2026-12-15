import { NextResponse } from "next/server";
import { withConnectingUser } from "@/src/lib/api-access/session";
import { revokePersonalToken } from "@/src/lib/api-access/tokens";

export const dynamic = "force-dynamic";

/** Revokes one of the signed-in user's personal keys. */
export async function DELETE(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return withConnectingUser(async (user) => {
    const tokenId = Number(id);
    if (!Number.isInteger(tokenId) || tokenId <= 0) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
    const revoked = await revokePersonalToken(user.auth_id, tokenId);
    if (!revoked) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
    return NextResponse.json({ message: "Key revoked" });
  });
}
