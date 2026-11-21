import { createElement } from "react";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import BlogPostNewsletter from "@/src/app/components/Emails/BlogPostNewsletter";
import { db } from "@/src/db";
import { newsletterSubscribers } from "@/src/db/schemas";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { getUnsubscribeHeaders, getUnsubscribePageUrl } from "@/src/lib/newsletter/unsubscribe";
import { getPost } from "@/src/lib/queries/post";
import { getSettings } from "@/src/lib/queries/settings";
import { sendEmail } from "@/src/lib/send-email";

/** Sends could hit the mail provider's rate limit; go in small batches. */
const BATCH_SIZE = 10;

/**
 * Emails a published post to every confirmed subscriber. Used to need no
 * permission at all, and also mailed people who never confirmed.
 */
export async function POST(request: NextRequest) {
  return checkPermission({ requiredPermission: "newsletters:write" }, async () => {
    try {
      const { postId, subject } = await request.json().catch(() => ({}));
      const post = postId ? await getPost(postId) : null;
      if (!post || post.status !== "published" || post.visibility === "private") {
        return NextResponse.json({ error: "Only published, public posts can be sent" }, { status: 404 });
      }

      const [settings, subscribers] = await Promise.all([
        getSettings(),
        db
          .select({ email: newsletterSubscribers.email })
          .from(newsletterSubscribers)
          .where(
            and(
              eq(newsletterSubscribers.status, "subscribed"),
              eq(newsletterSubscribers.verification_status, "verified")
            )
          ),
      ]);
      const from = `${settings.siteName?.value} Newsletter <${settings.newsletterEmailFrom?.value || settings.emailFrom?.value}>`;

      let sent = 0;
      const failed: string[] = [];
      for (let start = 0; start < subscribers.length; start += BATCH_SIZE) {
        const batch = subscribers.slice(start, start + BATCH_SIZE);
        const results = await Promise.allSettled(
          batch.map(({ email }) =>
            sendEmail({
              to: email,
              from,
              subject: subject || post.title || settings.siteName?.value || "New article",
              headers: getUnsubscribeHeaders(email),
              react: createElement(BlogPostNewsletter, {
                post: post as never,
                siteDescription: settings.siteDescription.value,
                siteName: settings.siteName.value,
                unsubscribeUrl: getUnsubscribePageUrl(email),
              }),
            })
          )
        );
        results.forEach((result, index) =>
          result.status === "fulfilled" ? sent++ : failed.push(batch[index].email)
        );
      }

      return NextResponse.json({
        success: failed.length === 0,
        sent,
        failed: failed.length,
        message: `Sent to ${sent} of ${subscribers.length} subscribers`,
      });
    } catch (error) {
      console.error("Newsletter sending failed:", error);
      return NextResponse.json({ error: "Failed to send newsletter" }, { status: 500 });
    }
  });
}
