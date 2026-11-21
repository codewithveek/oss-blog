import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { getUploadedResource } from "@/src/lib/cloudinary";
import { createMedia } from "@/src/lib/media";
import { mediaFromCloudinary } from "@/src/lib/media/cloudinary-record";

/**
 * Adds a file the browser uploaded to Cloudinary to the library. The record
 * is built from Cloudinary's own data for the public id, not from the
 * request, so nobody can add a URL or size that wasn't really uploaded.
 */
export async function POST(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:upload" }, async () => {
    const body = await request.json().catch(() => null);
    const publicId = typeof body?.public_id === "string" ? body.public_id : "";
    const resourceType = typeof body?.resource_type === "string" ? body.resource_type : "";
    if (!publicId) return NextResponse.json({ error: "public_id is required" }, { status: 400 });

    const resource = await getUploadedResource(publicId, resourceType);
    if (!resource) return NextResponse.json({ error: "That upload wasn't found on Cloudinary." }, { status: 404 });

    try {
      const original = typeof body?.original_filename === "string" ? body.original_filename : undefined;
      return NextResponse.json(await createMedia(mediaFromCloudinary(resource, original)));
    } catch (error) {
      console.error("Failed to save media:", error);
      return NextResponse.json({ error: "Failed to save media data" }, { status: 500 });
    }
  });
}
