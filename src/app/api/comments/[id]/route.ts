import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { COMMENT_STATUSES, setCommentStatus, type CommentStatus } from "@/src/lib/comments";

/** Approve, reject (hide) or restore a comment. */
export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const id = Number((await props.params).id);
  return checkPermission({ requiredPermission: "comments:moderate" }, async () => {
    const body = await request.json().catch(() => ({}));
    const status = body?.status as CommentStatus;
    if (!COMMENT_STATUSES.includes(status) || status === "deleted") {
      return NextResponse.json({ message: "Unknown status" }, { status: 400 });
    }
    return (await setCommentStatus(id, status))
      ? NextResponse.json({ message: "Comment updated" })
      : NextResponse.json({ message: "Comment not found" }, { status: 404 });
  });
}

/** Deletes a comment (kept as status "deleted", hidden everywhere). */
export async function DELETE(_request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const id = Number((await props.params).id);
  return checkPermission({ requiredPermission: "comments:delete" }, async () =>
    (await setCommentStatus(id, "deleted"))
      ? NextResponse.json({ message: "Comment deleted" })
      : NextResponse.json({ message: "Comment not found" }, { status: 404 })
  );
}
