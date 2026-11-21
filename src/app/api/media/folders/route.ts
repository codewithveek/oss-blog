import { NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { listFolders } from "@/src/lib/media";

export async function GET() {
  return checkPermission({ requiredPermission: "media:read" }, async () => {
    try {
      return NextResponse.json({ data: await listFolders() });
    } catch (error) {
      console.error("Failed to fetch folders:", error);
      return NextResponse.json({ data: null, message: "Folders couldn't be loaded." }, { status: 500 });
    }
  });
}
