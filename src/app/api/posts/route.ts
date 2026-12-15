import { getPaging, getPostListAccess } from "@/src/lib/auth/post-list-access";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { createPost } from "@/src/lib/posts/manage";
import { getPosts } from "@/src/lib/queries/posts";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const { page, limit } = getPaging(searchParams);
  const search = searchParams.get("search") as string;
  const { access, status } = await getPostListAccess(searchParams);
  const sortBy =
    (searchParams.get("sortBy") as "recent" | "published_at" | "popular") ||
    "recent";
  const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";
  const category = searchParams.get("category") as string;
  try {
    const results = await getPosts({
      page,
      limit,
      search,
      status,
      sortBy,
      sortOrder,
      category,
      access,
    });

    return NextResponse.json({
      ...results,
      message: "All posts fetched successfully",
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        data: null,
        error: error?.message,
        message: "Something went wrong... could not fetch posts",
      },
      {
        status: 500,
      }
    );
  }
}

export async function POST(req: NextRequest) {
  return await checkPermission({ requiredPermission: "posts:create" }, async (user) => {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ message: "Expected an object" }, { status: 400 });
    try {
      // The author is always the signed-in user, and publishing needs
      // posts:publish (both used to be taken from the request body).
      const result = await createPost(
        { id: user?.id ?? "", permissions: user?.permissions ?? [] },
        {
          title: typeof body.title === "string" ? body.title : "",
          content: typeof body.content === "string" ? body.content : undefined,
          summary: typeof body.summary === "string" ? body.summary : null,
          slug: typeof body.slug === "string" ? body.slug : undefined,
          status: body.status === "published" ? "published" : "draft",
          visibility: body.visibility === "private" ? "private" : "public",
          category_id: Number.isInteger(body.category_id) ? body.category_id : null,
          featured_image_id: Number.isInteger(body.featured_image_id) ? body.featured_image_id : null,
        }
      );
      if (!result.ok) return NextResponse.json({ data: null, message: result.message }, { status: result.status });
      return NextResponse.json({ data: result.data, message: "Post created successfully" });
    } catch (error) {
      console.error("Error creating post:", error);
      return NextResponse.json({ data: null, message: "Error creating post" }, { status: 500 });
    }
  });
}
