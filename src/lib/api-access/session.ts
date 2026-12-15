import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "@/src/lib/auth/next-auth";
import { userMayConnectApps } from "./authorize";

type ConnectingUser = NonNullable<Awaited<ReturnType<typeof userMayConnectApps>>> & { auth_id: string };

/** Runs a dashboard API handler for a signed-in user who may create keys and connect apps. */
export async function withConnectingUser(handler: (user: ConnectingUser) => Promise<Response>) {
  const session = await getSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await userMayConnectApps(session.user.id);
  if (!user?.auth_id) return NextResponse.json({ error: "Your account can't connect apps" }, { status: 403 });
  return handler(user as ConnectingUser);
}
