import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { listMedia } from "@/src/lib/media";
import { parseMediaFilters } from "@/src/lib/media/filters";

export async function GET(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:read" }, async () => {
    try {
      return NextResponse.json(await listMedia(parseMediaFilters(request.nextUrl.searchParams)));
    } catch (error) {
      console.error("Failed to fetch media:", error);
      return NextResponse.json({ error: "Failed to fetch media" }, { status: 500 });
    }
  });
}
