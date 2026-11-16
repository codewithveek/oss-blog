import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { parseUserAgent } from "@/src/utils/user-agent-parser";
import { trackPostView } from "@/src/utils/views-tracking";
import { getGeoLocation } from "@/src/utils/geo-ip";
import { getSession } from "@/src/lib/auth/next-auth";
import { getOrCreateSessionId } from "@/src/utils/views-tracking/session";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const userId = session?.user?.id;

    const body = await req.json();
    const { post_id, time_spent } = body;
    const cookieStore = await cookies();
    const referrer = req.headers.get("referer") || "";

    const { sessionId, isNewSession } = await getOrCreateSessionId(
      cookieStore,
      referrer
    );
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ip = forwardedFor ? forwardedFor.split(",")[0] : "127.0.0.1";

    const userAgent = req.headers.get("user-agent") || "";
    const deviceInfo = parseUserAgent(userAgent);
    const location = await getGeoLocation(ip);

    await trackPostView({
      postId: post_id,
      userId,
      ipAddress: ip,
      userAgent,
      referrer,
      sessionId,
      timeSpent: time_spent,
      deviceInfo: {
        type: deviceInfo.device.type,
        browser: deviceInfo.browser.name,
        os: deviceInfo.os.name,
      },
      location: {
        country: location.country,
        region: location.region,
        city: location.city,
      },
    });

    const response = NextResponse.json({ success: true });

    if (isNewSession) {
      response.cookies.set("viewSessionId", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60,
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("Error tracking view:", error);
    return NextResponse.json(
      { error: "Failed to track view" },
      { status: 500 }
    );
  }
}
