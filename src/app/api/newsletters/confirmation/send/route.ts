import { createElement } from "react";
import { getSiteUrl } from "@/src/utils/url";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { NewsletterConfirmationTemplate } from "@/src/app/components/Emails/Newsletter/Confirmation";
import { db } from "@/src/db";
import { newsletterSubscribers } from "@/src/db/schemas/newsletter.sql";
import { addHours } from "date-fns";
import crypto from "crypto";
import { sendEmail } from "@/src/lib/send-email";
import { getSettings } from "@/src/lib/queries/settings";
import { eq, sql } from "drizzle-orm";

export async function POST(req: NextRequest) {
  const { email, name } = await req.json();

  const verificationToken = crypto.randomBytes(32).toString("hex");
  const tokenExpiry = addHours(new Date(), 24);
  if (!email) {
    return NextResponse.json({
      error: "email is required",
    });
  }
  // getSiteUrl() includes the base path when the blog is on a sub-path.
  const confirmationUrl = `${getSiteUrl()}/newsletter/confirm?token=${verificationToken}`;
  const existingEmail = await db.query.newsletterSubscribers.findFirst({
    where: eq(sql`lower(${newsletterSubscribers.email})`, email.toLowerCase()),
  });
  if (existingEmail) {
    await db
      .update(newsletterSubscribers)
      .set({
        verification_token: verificationToken,
        verification_token_expires: tokenExpiry,
      })
      .where(eq(newsletterSubscribers.email, email));
  } else {
    await db.insert(newsletterSubscribers).values({
      email,
      name,
      verification_token: verificationToken,
      verification_token_expires: tokenExpiry,
    });
  }

  const siteSettings = await getSettings();
  await sendEmail({
    from: `${siteSettings?.siteName?.value} Newsletter <${siteSettings?.newsletterEmailFrom?.value || siteSettings?.emailFrom?.value}>`,
    to: email,
    subject: "Confirm your newsletter subscription",
    react: createElement(NewsletterConfirmationTemplate, {
      confirmationUrl,
      recipientEmail: email,
    }),
  });

  return NextResponse.json({
    message: "Please check your email to confirm subscription",
  });
}
