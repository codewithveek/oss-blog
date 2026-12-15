import "server-only";
import { and, desc, eq, gt, inArray, isNull, lt, or } from "drizzle-orm";
import { db } from "@/src/db";
import { apiTokens, oauthClients } from "@/src/db/schemas";
import { findUserWithPermissions } from "@/src/lib/queries/get-user";
import { displayPrefix, generateSecret, hashSecret } from "./crypto";
import {
  API_ACCESS_PERMISSION,
  formatScopes,
  normalizeScopes,
  parseScopes,
  type ApiActor,
  type ApiScope,
} from "./scopes";

type StoredKind = "personal" | "oauth_access" | "oauth_refresh";

/** How often last_used_at is written, so busy keys don't write on every call. */
const LAST_USED_RESOLUTION_MS = 5 * 60 * 1000;

export async function issueToken({
  userId,
  name,
  scopes,
  kind,
  clientId = null,
  expiresAt = null,
}: {
  userId: string;
  name: string;
  scopes: readonly ApiScope[];
  kind: StoredKind;
  clientId?: string | null;
  expiresAt?: Date | null;
}) {
  const secret = generateSecret(kind);
  const [{ id }] = await db
    .insert(apiTokens)
    .values({
      user_id: userId,
      name: name.slice(0, 100),
      token_hash: hashSecret(secret),
      prefix: displayPrefix(secret),
      scopes: formatScopes(normalizeScopes(scopes)),
      kind,
      client_id: clientId,
      expires_at: expiresAt,
    })
    .$returningId();
  return { id, secret };
}

/** A live token of one of the given kinds, by its secret. */
export async function findLiveToken(secret: string, kinds: StoredKind[]) {
  return db.query.apiTokens.findFirst({
    where: and(
      eq(apiTokens.token_hash, hashSecret(secret)),
      inArray(apiTokens.kind, kinds),
      isNull(apiTokens.revoked_at),
      or(isNull(apiTokens.expires_at), gt(apiTokens.expires_at, new Date()))
    ),
  });
}

/**
 * The person acting through a bearer token, or null. The owner is looked up
 * fresh (uncached) on every call, so a disabled account or a changed role
 * applies immediately.
 */
export async function verifyAccessToken(secret: string): Promise<ApiActor | null> {
  if (!/^ps[to]_[A-Za-z0-9_-]{20,}$/.test(secret)) return null;
  const token = await findLiveToken(secret, ["personal", "oauth_access"]);
  if (!token) return null;

  const user = await findUserWithPermissions(token.user_id, false);
  if (!user || user.auth_id !== token.user_id) return null;
  if (user.account_status && user.account_status !== "active") return null;
  if (!user.permissions.includes(API_ACCESS_PERMISSION)) return null;

  if (!token.last_used_at || Date.now() - token.last_used_at.getTime() > LAST_USED_RESOLUTION_MS) {
    await db.update(apiTokens).set({ last_used_at: new Date() }).where(eq(apiTokens.id, token.id)).catch(() => {});
  }

  return {
    userId: token.user_id,
    email: user.email,
    name: user.name,
    permissions: user.permissions,
    scopes: parseScopes(token.scopes),
    tokenId: token.id,
    clientId: token.client_id,
    expiresAt: token.expires_at,
  };
}

/** A user's personal keys, newest first. Secrets are never returned. */
export async function listPersonalTokens(userId: string) {
  return db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      prefix: apiTokens.prefix,
      scopes: apiTokens.scopes,
      created_at: apiTokens.created_at,
      last_used_at: apiTokens.last_used_at,
      expires_at: apiTokens.expires_at,
    })
    .from(apiTokens)
    .where(
      and(
        eq(apiTokens.user_id, userId),
        eq(apiTokens.kind, "personal"),
        isNull(apiTokens.revoked_at),
        or(isNull(apiTokens.expires_at), gt(apiTokens.expires_at, new Date()))
      )
    )
    .orderBy(desc(apiTokens.created_at), desc(apiTokens.id));
}

/** Apps the user has connected with OAuth and not disconnected. */
export async function listConnectedApps(userId: string) {
  const rows = await db
    .select({
      client_id: apiTokens.client_id,
      name: oauthClients.name,
      client_uri: oauthClients.client_uri,
      scopes: apiTokens.scopes,
      created_at: apiTokens.created_at,
      last_used_at: apiTokens.last_used_at,
    })
    .from(apiTokens)
    .innerJoin(oauthClients, eq(oauthClients.client_id, apiTokens.client_id))
    .where(
      and(
        eq(apiTokens.user_id, userId),
        eq(apiTokens.kind, "oauth_refresh"),
        isNull(apiTokens.revoked_at),
        gt(apiTokens.expires_at, new Date())
      )
    )
    .orderBy(desc(apiTokens.created_at));

  // One row per app: refresh tokens rotate, so an app may hold a few.
  const apps = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const known = apps.get(row.client_id!);
    if (!known) apps.set(row.client_id!, row);
    else if ((row.last_used_at?.getTime() ?? 0) > (known.last_used_at?.getTime() ?? 0)) {
      known.last_used_at = row.last_used_at;
    }
  }
  return [...apps.values()];
}

export async function revokePersonalToken(userId: string, id: number) {
  const [result] = await db
    .update(apiTokens)
    .set({ revoked_at: new Date() })
    .where(and(eq(apiTokens.id, id), eq(apiTokens.user_id, userId), eq(apiTokens.kind, "personal"), isNull(apiTokens.revoked_at)));
  return result.affectedRows > 0;
}

/** Disconnects an app: every access and refresh token it holds for the user. */
export async function revokeClientTokens(userId: string, clientId: string) {
  const [result] = await db
    .update(apiTokens)
    .set({ revoked_at: new Date() })
    .where(and(eq(apiTokens.user_id, userId), eq(apiTokens.client_id, clientId), isNull(apiTokens.revoked_at)));
  return result.affectedRows > 0;
}

/** Revokes one token by its secret (RFC 7009). Unknown tokens are not an error. */
export async function revokeBySecret(secret: string) {
  await db
    .update(apiTokens)
    .set({ revoked_at: new Date() })
    .where(and(eq(apiTokens.token_hash, hashSecret(secret)), isNull(apiTokens.revoked_at)));
}

/** Removes expired OAuth tokens; personal keys stay listed until revoked. */
export async function deleteExpiredOAuthTokens() {
  await db
    .delete(apiTokens)
    .where(and(inArray(apiTokens.kind, ["oauth_access", "oauth_refresh"]), lt(apiTokens.expires_at, new Date())));
}
