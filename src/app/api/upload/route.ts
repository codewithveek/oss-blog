import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { createMedia, findMediaByUrl } from "@/src/lib/media";
import { mediaFromStoredFile } from "@/src/lib/media/upload-record";
import { isUploadKey, MAX_UPLOAD_BYTES, parseDimension } from "@/src/lib/media/upload-rules";
import { getUploader, isStorageConfigured, STORAGE_NOT_CONFIGURED } from "@/src/lib/storage";

/**
 * Adds a file the browser uploaded to R2 (with a URL from /api/upload/sign)
 * to the library. Size and type are read from R2, not taken from the request.
 */
export async function POST(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:upload" }, async () => {
    if (!isStorageConfigured()) return NextResponse.json({ error: STORAGE_NOT_CONFIGURED }, { status: 503 });
    const body = await request.json().catch(() => null);
    if (!isUploadKey(body?.storageKey)) {
      return NextResponse.json({ error: "That isn't an upload from this site." }, { status: 400 });
    }

    const uploader = getUploader();
    let stored;
    try {
      stored = await uploader.get(body.storageKey);
    } catch {
      return NextResponse.json({ error: "That upload wasn't found in storage." }, { status: 404 });
    }

    const existing = await findMediaByUrl(stored.publicUrl || stored.url);
    if (existing) return NextResponse.json(existing);

    const record = mediaFromStoredFile(stored, {
      name: typeof body.name === "string" ? body.name : undefined,
      width: parseDimension(body.width),
      height: parseDimension(body.height),
    });
    // The signature already limits type and size; this guards against
    // anything else that ends up under uploads/.
    if (!record || stored.size > MAX_UPLOAD_BYTES) {
      await uploader.delete(body.storageKey).catch(() => {});
      return NextResponse.json({ error: "That file type or size isn't allowed." }, { status: 415 });
    }

    try {
      return NextResponse.json(await createMedia(record));
    } catch (error) {
      console.error("Failed to save media:", error);
      return NextResponse.json({ error: "Failed to save media data" }, { status: 500 });
    }
  });
}
