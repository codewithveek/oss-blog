import { createElement } from "react";
import crypto from "crypto";
import { addMinutes } from "date-fns";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { VerificationEmail } from "@/src/app/components/Emails/Verification";
import { db } from "@/src/db";
import { users, verificationTokens } from "@/src/db/schemas";
import { getSettings } from "@/src/lib/queries/settings";
import { sendEmail } from "@/src/lib/send-email";
import { getSiteUrl } from "@/src/utils/url";

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  if (!email) {
    return NextResponse.json(
      { success: false, message: "Email is required" },
      { status: 400 }
    );
  }

  const user = await db.query.users.findFirst({
    where: eq(users.email, String(email).trim().toLowerCase()),
  });

  // Same answer whether or not the address has an account, so this endpoint
  // can't be used to find out who is registered. Verified accounts and
  // Google accounts need no verification email.
  if (!user || user.email_verified || user.auth_type !== "local") {
    return NextResponse.json({ success: true });
  }

  const token = crypto.randomBytes(32).toString("hex");
  await db.insert(verificationTokens).values({
    user_id: user.auth_id as string,
    token,
    expires: addMinutes(new Date(), 15),
  });

  const siteSettings = await getSettings();
  await sendEmail({
    from: `${siteSettings?.siteName.value}: Account verification <${siteSettings?.emailFrom.value}>`,
    to: user.email,
    subject: "Verify your email address",
    react: createElement(VerificationEmail, {
      // getSiteUrl() includes the base path when the blog is on a sub-path.
      verificationLink: `${getSiteUrl()}/verify-email?token=${token}`,
    }),
  });

  return NextResponse.json({ success: true });
}
