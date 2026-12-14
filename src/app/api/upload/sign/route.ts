import { NextResponse } from "next/server";
import { createSignedUploadHandler } from "@fluxmedia/core/server";
import { getSession } from "@/src/lib/auth/next-auth";
import { getUserPermissions } from "@/src/lib/auth/permissions";
import { MAX_UPLOAD_BYTES, UPLOAD_MIME_TYPES, uploadFolder } from "@/src/lib/media/upload-rules";
import { getUploader, isStorageConfigured, STORAGE_NOT_CONFIGURED } from "@/src/lib/storage";

let handler: ((request: Request) => Promise<Response>) | null = null;

/**
 * Hands the browser a signed R2 upload URL. The content type and exact size
 * are part of the signature, so R2 rejects any other file. After uploading,
 * the browser calls POST /api/upload to add the file to the library.
 */
export async function POST(request: Request) {
  if (!isStorageConfigured()) return NextResponse.json({ error: STORAGE_NOT_CONFIGURED }, { status: 503 });
  handler ??= createSignedUploadHandler(getUploader(), {
    authorize: async () => {
      const session = await getSession();
      const email = session?.user?.email;
      if (!email) return null;
      return (await getUserPermissions(email)).includes("media:upload") ? session.user : null;
    },
    allowedTypes: UPLOAD_MIME_TYPES,
    maxSize: MAX_UPLOAD_BYTES,
    folder: () => uploadFolder(),
    expiresIn: 600,
    onError: (error) => console.error("Upload signing failed:", error),
  });
  return handler(request);
}
