import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { createMedia } from "@/src/lib/media";
import { downloadRemoteFile, RemoteFileError } from "@/src/lib/media/fetch-remote";
import { mediaFromStoredFile } from "@/src/lib/media/upload-record";
import { uploadFolder } from "@/src/lib/media/upload-rules";
import { getUploader, isStorageConfigured, STORAGE_NOT_CONFIGURED } from "@/src/lib/storage";

/** Copies a file from a public web address into storage and the library. */
export async function POST(request: NextRequest) {
  return checkPermission({ requiredPermission: "media:upload" }, async () => {
    if (!isStorageConfigured()) return NextResponse.json({ error: STORAGE_NOT_CONFIGURED }, { status: 503 });
    const body = await request.json().catch(() => null);
    if (typeof body?.url !== "string") return NextResponse.json({ error: "Enter a full http(s) address." }, { status: 400 });
    const name = typeof body.filename === "string" ? body.filename.trim().slice(0, 120) : "";

    let file;
    try {
      file = await downloadRemoteFile(body.url);
    } catch (error) {
      const message = error instanceof RemoteFileError ? error.message : "That file couldn't be copied.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    try {
      const stored = await getUploader().upload(file.body, {
        folder: uploadFolder(),
        filename: name || file.filename,
        contentType: file.contentType,
      });
      const record = mediaFromStoredFile({ ...stored, contentType: stored.contentType || file.contentType }, { name: name || file.filename });
      if (!record) {
        await getUploader().delete(stored.storageKey || stored.id).catch(() => {});
        return NextResponse.json({ error: "That file type isn't allowed." }, { status: 415 });
      }
      return NextResponse.json(await createMedia(record));
    } catch (error) {
      console.error("Upload from URL failed:", error);
      return NextResponse.json({ error: "That file couldn't be stored. Try again." }, { status: 502 });
    }
  });
}
