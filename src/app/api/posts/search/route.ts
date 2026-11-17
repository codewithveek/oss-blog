import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";
import { getSession } from "@/src/lib/auth/next-auth";
import { PostInsert } from "@/src/types";
import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { anyContainsText, containsText, postInCategory } from "@/src/db/helpers/search";

import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 50);

  const session = await getSession();
  // Only dashboard users may search drafts or other statuses; everyone else
  // gets published, public posts whatever the query string says.
  const isStaff = session?.user?.permissions?.includes("dashboard:access") === true;
  const access = isStaff ? searchParams.get("access") : null;
  const query = searchParams.get("q");
  const titleOnly = Boolean(searchParams.get("titleOnly")) || false;
  const category = searchParams.get("category");
  const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";
  const sortBy = searchParams.get("sortBy") as
    | "relevant"
    | "recent"
    | "popular";
  const status = isStaff
    ? (searchParams.get("status") as NonNullable<PostInsert["status"] | "all">) || "published"
    : "published";
  const offset = (page - 1) * limit;

  const whereConditions = [];

  if (query && !titleOnly) {
    whereConditions.push(
      anyContainsText([posts.title, posts.content], query)
    );
  } else if (query && titleOnly) {
    whereConditions.push(containsText(posts.title, query));
  }
  if (access === "dashboard" && session?.user?.role_id !== 1) {
    whereConditions.push(eq(posts.author_id, session?.user?.id as string));
  }
  if (status && status !== "all") {
    whereConditions.push(eq(posts.status, status));
  }
  if (access !== "dashboard") {
    whereConditions.push(or(isNull(posts.visibility), eq(posts.visibility, "public")));
  }
  if (category) {
    whereConditions.push(
      postInCategory(category)
    );
  }

  try {
    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(posts)
      .where(and(...whereConditions));
    const total = Number(totalResult[0].count);

    let orderBy;
    switch (sortBy) {
      case "recent":
        orderBy = [desc(posts.created_at), desc(posts.is_sticky)];
        break;
      case "popular":
        orderBy = [
          sortOrder === "desc"
            ? desc(
                sql`(SELECT COUNT(*) FROM PostViews WHERE post_id = ${posts.id})`
              )
            : asc(
                sql`(SELECT COUNT(*) FROM PostViews WHERE post_id = ${posts.id})`
              ),
          desc(posts.is_sticky),
        ];
        break;
      case "relevant":
      default:
        orderBy = [
          sortOrder === "desc" ? desc(posts.created_at) : asc(posts.created_at),
          desc(posts.is_sticky),
        ];
        break;
    }

    const _posts = await db.query.posts.findMany({
      limit,
      offset,

      orderBy,

      where: whereConditions.length > 0 ? and(...whereConditions) : undefined,
      with: {
        views: {
          columns: { id: true },
        },
        featured_image: {
          columns: {
            url: true,
            alt_text: true,
            caption: true,
          },
        },
        category: {
          columns: {
            name: true,
            slug: true,
            id: true,
          },
        },
        author: {
          columns: { auth_id: true, name: true, avatar: true, username: true },
        },
      },
    });

    const transformedPosts = _posts.map((post) => {
      const { views, ...postWithoutViews } = post;
      const viewsCount = views.length;
      return {
        ...postWithoutViews,
        views: { count: viewsCount },
      };
    });

    return NextResponse.json({
      data: transformedPosts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      message: "Search results fetched successfully",
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: error?.message,
        message: "Something went wrong... could not fetch search results",
      },
      {
        status: 500,
      }
    );
  }
}
