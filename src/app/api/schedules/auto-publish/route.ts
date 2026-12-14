import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/src/lib/cron/auth";
import { publishDuePosts } from "@/src/lib/queries/scheduled-posts";

export const dynamic = "force-dynamic";

/**
 * Publishes scheduled posts that are due. Call it every few minutes from a
 * scheduler with `Authorization: Bearer <CRON_SECRET>` (Vercel Cron uses GET).
 */
async function handler(req: NextRequest) {
  if (!isAuthorizedCronRequest(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const published = await publishDuePosts();
    if (published.length) {
      revalidateTag("getPostWithCache", { expire: 0 });
      revalidateTag("getPlainPostWithCache", { expire: 0 });
    }
    return NextResponse.json({ published });
  } catch (error) {
    console.error("Auto-publish failed:", error);
    return NextResponse.json({ error: "Auto-publish failed" }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
