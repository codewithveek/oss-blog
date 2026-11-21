import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { generateSignature, isCloudinaryConfigured } from "@/src/lib/cloudinary";
import { sanitizeFolder } from "@/src/lib/media/filters";

/** Signs a direct browser upload to Cloudinary. Only people who can upload get one. */
export async function GET(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:upload" }, async () => {
    if (!isCloudinaryConfigured()) {
      return NextResponse.json({ error: "Uploads aren't set up. Add the Cloudinary keys." }, { status: 503 });
    }
    const folder = sanitizeFolder(request.nextUrl.searchParams.get("folder"));
    const timestamp = Math.round(Date.now() / 1000);
    return NextResponse.json({
      signature: generateSignature(folder, timestamp),
      timestamp,
      folder,
      cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
    });
  });
}
