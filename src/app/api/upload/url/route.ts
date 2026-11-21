import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { isCloudinaryConfigured, uploadFromUrl } from "@/src/lib/cloudinary";
import { createMedia } from "@/src/lib/media";
import { mediaFromCloudinary } from "@/src/lib/media/cloudinary-record";
import { isHttpUrl, sanitizeFolder } from "@/src/lib/media/filters";

/** Copies a file from a public URL into Cloudinary and the library. */
export async function POST(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:upload" }, async () => {
    if (!isCloudinaryConfigured()) {
      return NextResponse.json({ error: "Uploads aren't set up. Add the Cloudinary keys." }, { status: 503 });
    }
    const body = await request.json().catch(() => null);
    if (!isHttpUrl(body?.url)) {
      return NextResponse.json({ error: "Enter a full http(s) address." }, { status: 400 });
    }
    const filename = typeof body.filename === "string" ? body.filename.trim().slice(0, 120) : "";
    try {
      const resource = await uploadFromUrl({ url: body.url, folder: sanitizeFolder(body.folder), filename });
      return NextResponse.json(await createMedia(mediaFromCloudinary(resource, filename)));
    } catch (error) {
      console.error("Upload from URL failed:", error);
      return NextResponse.json(
        { error: "That file couldn't be copied. Check the address is public and points to a file." },
        { status: 502 }
      );
    }
  });
}
