import { checkPermission } from "@/src/lib/auth/check-permission";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas/posts.sql";
import { NextResponse } from "next/server";
import { and, count, eq, gte, inArray, lt } from "drizzle-orm";
import { calculatePercentageDifference } from "@/src/utils";

async function handleGet() {
  try {
    const totalPosts = await db
      .select({ count: count() })
      .from(posts)
      .where(inArray(posts.status, ["published", "draft"]));

    const now = new Date();
    const oneWeekAgo = new Date(now);
    oneWeekAgo.setDate(now.getDate() - 7);
    const twoWeeksAgo = new Date(now);
    twoWeeksAgo.setDate(now.getDate() - 14);

    const currentWeekPosts = await db
      .select({ count: count() })
      .from(posts)
      .where(
        and(
          inArray(posts.status, ["published", "draft"]),
          gte(posts.created_at, oneWeekAgo),
          lt(posts.created_at, now)
        )
      );

    const previousWeekPosts = await db
      .select({ count: count() })
      .from(posts)
      .where(
        and(
          inArray(posts.status, ["published", "draft"]),
          gte(posts.created_at, twoWeeksAgo),
          lt(posts.created_at, oneWeekAgo)
        )
      );

    const currentWeekCount = currentWeekPosts[0].count;
    const previousWeekCount = previousWeekPosts[0].count;
    const isUp = currentWeekCount > previousWeekCount;

    return NextResponse.json({
      total: totalPosts[0].count,
      weeklyGrowth: calculatePercentageDifference(
        previousWeekCount,
        currentWeekCount
      ).raw,
      isUp,
    });
  } catch (error) {
    console.error("Error fetching posts analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch posts analytics" },
      { status: 500 }
    );
  }
}

// Site statistics are for dashboard users who may view analytics.
export async function GET() {
  return checkPermission({ requiredPermission: "analytics:view" }, handleGet);
}
