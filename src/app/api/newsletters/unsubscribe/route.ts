import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/db";
import { newsletterSubscribers } from "@/src/db/schemas";
import { verifyUnsubscribeToken } from "@/src/lib/newsletter/unsubscribe";

/**
 * Unsubscribes the address in a signed link. Accepts the one-click POST
 * mail apps send (RFC 8058, parameters in the URL) and the form on
 * /newsletter/unsubscribe (JSON body). GET does nothing, because link
 * scanners prefetch URLs.
 */
export async function POST(request: NextRequest) {
  const body = request.headers.get("content-type")?.includes("application/json")
    ? await request.json().catch(() => ({}))
    : {};
  const email = String(body?.email ?? request.nextUrl.searchParams.get("email") ?? "").trim().toLowerCase();
  const token = String(body?.token ?? request.nextUrl.searchParams.get("token") ?? "");

  if (!email || !verifyUnsubscribeToken(email, token)) {
    return NextResponse.json({ message: "This unsubscribe link isn't valid" }, { status: 400 });
  }

  await db
    .update(newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribed_at: new Date() })
    .where(eq(newsletterSubscribers.email, email));

  // Same answer whether or not the address was subscribed.
  return NextResponse.json({ message: "Unsubscribed" });
}
