import "server-only";
import { and, inArray, lt, or } from "drizzle-orm";
import { db } from "@/src/db";
import { apiTokens, oauthCodes } from "@/src/db/schemas";

/** Removes expired/redeemed OAuth artifacts so the tables don't grow forever. */
export async function deleteExpiredOAuthArtifacts() {
  const now = new Date();
  const usedBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  await Promise.all([
    db
      .delete(apiTokens)
      .where(and(inArray(apiTokens.kind, ["oauth_access", "oauth_refresh"]), lt(apiTokens.expires_at, now))),
    // Drop codes that expired, or were redeemed over a day ago (kept briefly for replay detection).
    db.delete(oauthCodes).where(or(lt(oauthCodes.expires_at, now), lt(oauthCodes.used_at, usedBefore))),
  ]);
}
