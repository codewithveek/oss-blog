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

/** A live token row for this secret, or null if missing, revoked or expired. */
export async function findLiveToken(secret: string, kinds: readonly StoredKind[]) {
  const now = new Date();
  return db.query.apiTokens.findFirst({
    where: and(
      eq(apiTokens.token_hash, hashSecret(secret)),
      inArray(apiTokens.kind, [...kinds]),
      isNull(apiTokens.revoked_at),
      or(isNull(apiTokens.expires_at), gt(apiTokens.expires_at, now))
    ),
  });
}

/** Resolves a bearer token to the person and powers behind it. */
export async function verifyAccessToken(secret: string): Promise<ApiActor | null> {
  const row = await findLiveToken(secret, ["personal", "oauth_access"]);
  if (!row) return null;

  const user = await findUserWithPermissions(row.user_id, false);
  if (!user || user.auth_id !== row.user_id) return null;
  if (user.account_status && user.account_status !== "active") return null;
  if (!user.permissions.includes(API_ACCESS_PERMISSION)) return null;

  const lastUsed = row.last_used_at?.getTime() ?? 0;
  if (Date.now() - lastUsed > LAST_USED_RESOLUTION_MS) {
    db.update(apiTokens)
      .set({ last_used_at: new Date() })
      .where(eq(apiTokens.id, row.id))
      .catch(() => {});
  }

  return {
    userId: row.user_id,
    email: user.email,
    name: user.name,
    permissions: user.permissions,
    scopes: parseScopes(row.scopes),
    tokenId: row.id,
    clientId: row.client_id,
    expiresAt: row.expires_at,
  };
}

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
      revoked_at: apiTokens.revoked_at,
    })
    .from(apiTokens)
    .where(and(eq(apiTokens.user_id, userId), eq(apiTokens.kind, "personal")))
    .orderBy(desc(apiTokens.created_at));
}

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
