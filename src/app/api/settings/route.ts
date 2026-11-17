import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { getPublicSettings, getSettings, updateSettings } from "@/src/lib/queries/settings";

/**
 * Everyone gets the public settings; users who may read settings get all of
 * them (secrets stay encrypted).
 */
export async function GET() {
  try {
    const full = await checkPermission({ requiredPermission: "settings:read" }, async () => true).catch(
      () => false
    );
    const settings = full === true ? await getSettings() : await getPublicSettings();
    return NextResponse.json({ data: settings, message: "Settings fetched successfully" });
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // Saving settings used to need no permission at all.
  return checkPermission({ requiredPermission: "settings:write" }, async () => {
    try {
      const data = await request.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return NextResponse.json({ error: "Expected an object of settings" }, { status: 400 });
      }
      await updateSettings(data);
      revalidatePath("/", "layout");
      revalidateTag("getSettings", { expire: 0 });
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("Failed to save settings:", error);
      return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
    }
  });
}
