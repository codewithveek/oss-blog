import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/src/lib/cron/auth";
import { getAggregatedPostViews } from "@/src/lib/queries/aggregated-post-views";

export const dynamic = "force-dynamic";

/** Rolls up yesterday's views. Called daily with the cron secret. */
async function handler(req: NextRequest) {
  if (!isAuthorizedCronRequest(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await getAggregatedPostViews();
    return NextResponse.json({ success: true, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("Daily post views job failed:", error);
    return NextResponse.json({ error: "Updating daily post views failed" }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
