import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { countCoverUses, deleteMedia, updateMedia } from "@/src/lib/media";
import { parseMediaUpdate } from "@/src/lib/media/filters";

type Props = { params: Promise<{ id: string }> };
const parseId = async (props: Props) => {
  const id = Number((await props.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

/** How many articles use the file as a cover (shown before deleting). */
export async function GET(_request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:read" }, async () =>
    id ? NextResponse.json({ coverUses: await countCoverUses(id) }) : NextResponse.json({ message: "Not found" }, { status: 404 })
  );
}

/** Renames a file or changes its alt text and caption. */
export async function PATCH(request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:edit" }, async () => {
    const changes = parseMediaUpdate(await request.json().catch(() => null));
    if (!id) return NextResponse.json({ message: "Not found" }, { status: 404 });
    if (!changes) return NextResponse.json({ message: "Name, alt text or caption is invalid." }, { status: 400 });
    const media = await updateMedia(id, changes);
    return media ? NextResponse.json({ data: media }) : NextResponse.json({ message: "Not found" }, { status: 404 });
  });
}

/** Removes a file from the library (see deleteMedia). */
export async function DELETE(_request: NextRequest, props: Props) {
  const id = await parseId(props);
  return checkPermission({ requiredPermission: "media:delete" }, async () =>
    id && (await deleteMedia(id))
      ? NextResponse.json({ message: "Removed from the library" })
      : NextResponse.json({ message: "Not found" }, { status: 404 })
  );
}
