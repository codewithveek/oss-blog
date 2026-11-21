import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/db";
import { users } from "@/src/db/schemas";
import { getSession } from "@/src/lib/auth/next-auth";
import { buildUserUpdate } from "@/src/lib/users/admin";

const findUser = (authId: string) =>
  db.query.users.findFirst({
    where: eq(users.auth_id, authId),
    columns: { password: false },
    with: { role: { columns: { id: true, name: true } } },
  });

/** One account: for its owner or users with users:read (it used to be public). */
export async function GET(_req: NextRequest, props: { params: Promise<{ authId: string }> }) {
  const { authId } = await props.params;
  const session = await getSession();
  const actor = session?.user;
  if (!actor) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (actor.id !== authId && !actor.permissions?.includes("users:read")) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  const user = await findUser(authId);
  return user
    ? NextResponse.json({ data: user })
    : NextResponse.json({ data: null, message: "User not found" }, { status: 404 });
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ authId: string }> }) {
  const { authId } = await props.params;
  const session = await getSession();
  const actor = session?.user;
  if (!actor) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const target = await db.query.users.findFirst({
      where: eq(users.auth_id, authId),
      columns: { auth_id: true, auth_type: true, email: true },
    });
    if (!target) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const result = await buildUserUpdate(target, body ?? {}, {
      id: actor.id,
      permissions: actor.permissions ?? [],
    });
    if (!result.ok) return NextResponse.json({ message: result.error }, { status: result.status });

    if (Object.keys(result.value).length) {
      await db.update(users).set(result.value).where(eq(users.auth_id, authId));
      // Session lookups cache users and their permissions briefly.
      revalidateTag("getUserWithPermissions", { expire: 0 });
      revalidateTag(`getUserPermissions-${target.email}`, { expire: 0 });
    }
    return NextResponse.json({ data: await findUser(authId), message: "User updated" });
  } catch (error) {
    console.error("User update failed:", error);
    return NextResponse.json({ message: "The user couldn't be updated" }, { status: 500 });
  }
}
