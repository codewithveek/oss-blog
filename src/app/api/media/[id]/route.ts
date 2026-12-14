import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { deleteMedia, getMedia, getMediaUsage, updateMedia } from "@/src/lib/media";
import { parseMediaUpdate } from "@/src/lib/media/filters";
import { getUploader, isStorageConfigured, storageKeyFromUrl } from "@/src/lib/storage";

type Props = { params: Promise<{ id: string }> };
const parseId = async (props: Props) => {
  const id = Number((await props.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
};
const notFound = () => NextResponse.json({ message: "Not found" }, { status: 404 });

/** Where the file is used (shown before removing it). */
export async function GET(_request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:read" }, async () => {
    const media = id ? await getMedia(id) : null;
    if (!media) return notFound();
    // inStorage: the file is in our bucket, so removing it can delete it.
    return NextResponse.json({ ...(await getMediaUsage(media)), inStorage: storageKeyFromUrl(media.url) !== null });
  });
}

/** Renames a file or changes its alt text and caption. */
export async function PATCH(request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:edit" }, async () => {
    const changes = parseMediaUpdate(await request.json().catch(() => null));
    if (!id) return notFound();
    if (!changes) return NextResponse.json({ message: "Name, alt text or caption is invalid." }, { status: 400 });
    const media = await updateMedia(id, changes);
    return media ? NextResponse.json({ data: media }) : notFound();
  });
}

/**
 * Removes a file from the library. The stored file is deleted too when it
 * is in our bucket and no article body shows it; otherwise it stays, so
 * those articles keep their images.
 */
export async function DELETE(_request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:delete" }, async () => {
    const media = id ? await getMedia(id) : null;
    if (!media) return notFound();
    const { contentUses } = await getMediaUsage(media);
    if (!(await deleteMedia(media.id))) return notFound();

    const key = storageKeyFromUrl(media.url);
    let fileDeleted = false;
    if (key && contentUses === 0 && isStorageConfigured()) {
      try {
        await getUploader().delete(key);
        fileDeleted = true;
      } catch (error) {
        console.error("Stored file couldn't be deleted:", key, error);
      }
    }
    return NextResponse.json({ message: "Removed from the library", fileDeleted });
  });
}
