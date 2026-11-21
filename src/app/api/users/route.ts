import { db } from "@/src/db";
import { users } from "@/src/db/schemas";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { buildNewUser } from "@/src/lib/users/admin";
import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { anyContainsText, containsText, postInCategory } from "@/src/db/helpers/search";

import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 100);
  const roleId = Number(searchParams.get("role")) || null;
  const search = searchParams.get("search");
  const sortBy = searchParams.get("sortBy") === "name" ? "name" : "created_at";
  const sortOrder = searchParams.get("sortOrder") || "desc";

  const offset = (page - 1) * limit;
  return await checkPermission(
    { requiredPermission: "users:read" },
    async () => {
      const whereConditions = [];
      if (roleId) whereConditions.push(eq(users.role_id, roleId));
      if (search) {
        whereConditions.push(
          anyContainsText([users.name, users.email, users.username], search)
        );
      }

      try {
        const totalResult = await db
          .select({ count: sql<number>`count(*)` })
          .from(users)
          .where(and(...whereConditions));

        const total = Number(totalResult[0].count);

        const _users = await db.query.users.findMany({
          columns: {
            password: false,
          },
          limit,
          offset,
          orderBy: [
            sortOrder === "desc" ? desc(users[sortBy]) : asc(users[sortBy]),
          ],
          where:
            whereConditions?.length > 0 ? and(...whereConditions) : undefined,
        });

        return NextResponse.json({
          data: _users,
          meta: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
          },
          message: "Users fetched successfully",
        });
      } catch (error: any) {
        return NextResponse.json(
          {
            data: null,
            error: error?.message,
            message: "Something went wrong... could not fetch users",
          },
          {
            status: 500,
          }
        );
      }
    }
  );
}

export async function POST(req: NextRequest) {
  return checkPermission({ requiredPermission: "users:write" }, async () => {
    try {
      const body = await req.json().catch(() => ({}));
      const result = await buildNewUser(body ?? {});
      if (!result.ok) return NextResponse.json({ message: result.error }, { status: result.status });
      const [created] = await db.insert(users).values(result.value).$returningId();
      const user = await db.query.users.findFirst({
        where: eq(users.id, created.id),
        columns: { password: false },
      });
      return NextResponse.json({ data: user, message: "User created" }, { status: 201 });
    } catch (error) {
      console.error("User creation failed:", error);
      return NextResponse.json({ message: "The user couldn't be created" }, { status: 500 });
    }
  });
}
