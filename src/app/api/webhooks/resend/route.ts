import { Webhook } from "svix";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/db";
import {
  emailEvents,
  newsletterSubscribers,
  newsletters,
} from "@/src/db/schemas";
import { eq } from "drizzle-orm";
import { ResendWebhookEvent } from "@/src/types";

export async function POST(req: NextRequest) {
  try {
    const payload = await verifyWebhookSignature(req);

    const [newsletter] = await db
      .select()
      .from(newsletters)
      .where(eq(newsletters.resend_email_id, payload.data.email_id))
      .limit(1);

    const [subscriber] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, payload.data.to))
      .limit(1);

    const eventType = payload.type.split(".")[1] as
      | "sent"
      | "clicked"
      | "opened"
      | "complained"
      | "bounced";
    await db.insert(emailEvents).values({
      email_id: payload.data.email_id,
      newsletter_id: newsletter?.id,
      subscriber_id: subscriber?.id,
      event_type: eventType,
      event_data: payload.data,
    });

    switch (payload.type) {
      case "email.bounced":
      case "email.complained":
        if (subscriber) {
          await db
            .update(newsletterSubscribers)
            .set({
              status: "unsubscribed",
              unsubscribed_at: new Date(),
            })
            .where(eq(newsletterSubscribers.id, subscriber.id));
        }
        break;
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("Webhook error:", error);
    return new NextResponse("Internal error", { status: 400 });
  }
}

async function verifyWebhookSignature(req: NextRequest) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) throw new Error("RESEND_WEBHOOK_SECRET is not set");

  // Signature verification needs the exact raw body, so read it once as text.
  const payload = await req.text();
  const webhook = new Webhook(secret);
  // Throws when the signature or timestamp is invalid.
  webhook.verify(payload, {
    "svix-id": req.headers.get("svix-id") ?? "",
    "svix-timestamp": req.headers.get("svix-timestamp") ?? "",
    "svix-signature": req.headers.get("svix-signature") ?? "",
  });

  return JSON.parse(payload) as ResendWebhookEvent;
}

// TODO: fix this API
