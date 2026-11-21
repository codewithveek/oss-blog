import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { COMMENT_STATUSES, listCommentsForModeration, type CommentStatus } from "@/src/lib/comments";

/** Moderation queue: every comment by status, with post and author. */
export async function GET(request: NextRequest) {
  return checkPermission({ requiredPermission: "comments:moderate" }, async () => {
    const { searchParams } = request.nextUrl;
    const requested = searchParams.get("status");
    const status = COMMENT_STATUSES.includes(requested as CommentStatus) ? (requested as CommentStatus) : "all";
    const result = await listCommentsForModeration({
      status,
      search: (searchParams.get("q") ?? "").trim(),
      page: Math.max(Number(searchParams.get("page")) || 1, 1),
      limit: Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 100),
    });
    return NextResponse.json(result);
  });
}
