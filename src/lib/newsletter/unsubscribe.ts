import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { getSiteUrl } from "@/src/utils/url";

/**
 * Unsubscribe links carry the address and an HMAC of it, so they work
 * without a stored token and can't be forged for someone else's address.
 */
function secret() {
  const value = process.env.NEXTAUTH_SECRET || process.env.ENCRYPTION_KEY;
  if (!value) throw new Error("NEXTAUTH_SECRET or ENCRYPTION_KEY must be set to sign unsubscribe links");
  return value;
}

export function createUnsubscribeToken(email: string) {
  return createHmac("sha256", secret())
    .update(`newsletter-unsubscribe:${email.trim().toLowerCase()}`)
    .digest("base64url");
}

export function verifyUnsubscribeToken(email: string, token: string) {
  const expected = Buffer.from(createUnsubscribeToken(email));
  const given = Buffer.from(token || "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const query = (email: string) =>
  `email=${encodeURIComponent(email)}&token=${encodeURIComponent(createUnsubscribeToken(email))}`;

/** Page link for the email footer (asks the reader to confirm). */
export function getUnsubscribePageUrl(email: string) {
  return `${getSiteUrl()}/newsletter/unsubscribe?${query(email)}`;
}

/**
 * Headers for one-click unsubscribe (RFC 8058): mail apps show their own
 * unsubscribe button and POST to this URL.
 */
export function getUnsubscribeHeaders(email: string) {
  return {
    "List-Unsubscribe": `<${getSiteUrl()}/api/newsletters/unsubscribe?${query(email)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
