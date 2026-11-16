import { db } from "@/src/db";
import { users } from "@/src/db/schemas";
import { eq } from "drizzle-orm";

import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest, props: { params: Promise<{ username: string }> }) {
  const params = await props.params;
  const { username } = params;

  try {
    if (!username)
      return NextResponse.json(
        {
          data: null,
          message: "No 'username' provided",
        },
        { status: 400 }
      );

    const user = await db.query.users.findFirst({
      where: eq(users.username, username.toLowerCase()),
    });
    if (!user)
      return NextResponse.json(
        {
          data: null,
          message: "User not found",
        },
        { status: 404 }
      );
    return NextResponse.json({
      data: user,
      message: "User retrieved successfully",
    });
  } catch (error: any) {
    return NextResponse.json({
      data: null,
      error: error?.message,
      message: "Something went wrong... could not fetch user",
    });
  }
}
