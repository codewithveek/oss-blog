import { NextRequest, NextResponse } from "next/server";
import { getPublicAuthor } from "@/src/lib/queries/authors";
import { getPosts } from "@/src/lib/queries/posts";

/**
 * An author's published, public posts. Status can't be chosen here: drafts
 * and private posts are only listed in the dashboard.
 */
export async function GET(req: NextRequest, props: { params: Promise<{ username: string }> }) {
  const { username } = await props.params;
  const page = Math.max(Number(req.nextUrl.searchParams.get("page")) || 1, 1);
  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 12, 1), 50);

  try {
    const author = username ? await getPublicAuthor(username) : null;
    if (!author) {
      return NextResponse.json({ data: null, message: "Author not found" }, { status: 404 });
    }
    const result = await getPosts({ authorId: author.auth_id as string, page, limit });
    return NextResponse.json({ ...result, message: "Posts fetched successfully" });
  } catch (error) {
    console.error("Author posts failed:", error);
    return NextResponse.json(
      { data: null, message: "Could not fetch posts" },
      { status: 500 }
    );
  }
}
