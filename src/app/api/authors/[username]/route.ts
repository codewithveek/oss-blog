import { NextResponse, type NextRequest } from "next/server";
import { getPublicAuthor } from "@/src/lib/queries/authors";

/** Public author profile. Returns only display fields (see getPublicAuthor). */
export async function GET(_req: NextRequest, props: { params: Promise<{ username: string }> }) {
  const { username } = await props.params;
  try {
    const author = username ? await getPublicAuthor(username) : null;
    if (!author) {
      return NextResponse.json({ data: null, message: "Author not found" }, { status: 404 });
    }
    // auth_id is an internal identifier; it stays on the server.
    const { auth_id: _authId, ...profile } = author;
    return NextResponse.json({ data: profile, message: "Author retrieved successfully" });
  } catch (error) {
    console.error("Author lookup failed:", error);
    return NextResponse.json(
      { data: null, message: "Could not fetch the author" },
      { status: 500 }
    );
  }
}
