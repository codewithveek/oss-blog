import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/src/db";
import { apiTokens, oauthClients, oauthCodes } from "@/src/db/schemas";
import { findUserWithPermissions } from "@/src/lib/queries/get-user";
import { generateClientId, generateSecret, hashSecret, verifyPkce } from "./crypto";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTHORIZATION_CODE_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  redirectUriMatches,
  sameResource,
  type ClientRegistration,
} from "./oauth-rules";
import { API_ACCESS_PERMISSION, formatScopes, parseScopes, type ApiScope } from "./scopes";
import { findLiveToken, issueToken } from "./tokens";

export async function registerClient(registration: ClientRegistration) {
  const clientId = generateClientId();
  await db.insert(oauthClients).values({
    client_id: clientId,
    name: registration.name,
    client_uri: registration.client_uri,
    redirect_uris: registration.redirect_uris,
  });
  return { client_id: clientId, ...registration };
}

export async function getClient(clientId: string) {
  if (!clientId || clientId.length > 64) return undefined;
  return db.query.oauthClients.findFirst({ where: eq(oauthClients.client_id, clientId) });
}

export function clientAcceptsRedirect(client: { redirect_uris: string[] }, redirectUri: string) {
  return redirectUriMatches(redirectUri, client.redirect_uris);
}

export async function createAuthorizationCode(input: {
  clientId: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  scopes: readonly ApiScope[];
  resource: string | null;
}) {
  const code = generateSecret("code");
  await db.insert(oauthCodes).values({
    code_hash: hashSecret(code),
    client_id: input.clientId,
    user_id: input.userId,
    redirect_uri: input.redirectUri,
    code_challenge: input.codeChallenge,
    scopes: formatScopes(input.scopes),
    resource: input.resource,
    expires_at: new Date(Date.now() + AUTHORIZATION_CODE_TTL_SECONDS * 1000),
  });
  return code;
}

export class OAuthError extends Error {
  constructor(
    public code: "invalid_request" | "invalid_grant" | "invalid_client" | "invalid_target" | "unsupported_grant_type",
    message: string
  ) {
    super(message);
  }
}

/** The account must still be allowed to use the dashboard when tokens are handed out. */
async function assertUserMayConnect(userId: string) {
  const user = await findUserWithPermissions(userId, false);
  if (!user || user.auth_id !== userId || (user.account_status && user.account_status !== "active")) {
    throw new OAuthError("invalid_grant", "The account can no longer be used");
  }
  if (!user.permissions.includes(API_ACCESS_PERMISSION)) {
    throw new OAuthError("invalid_grant", "The account can't use the dashboard");
  }
}

async function issueTokenPair(userId: string, clientId: string, clientName: string, scopes: ApiScope[]) {
  const now = Date.now();
  const access = await issueToken({
    userId,
    name: clientName,
    scopes,
    kind: "oauth_access",
    clientId,
    expiresAt: new Date(now + ACCESS_TOKEN_TTL_SECONDS * 1000),
  });
  const refresh = await issueToken({
    userId,
    name: clientName,
    scopes,
    kind: "oauth_refresh",
    clientId,
    expiresAt: new Date(now + REFRESH_TOKEN_TTL_SECONDS * 1000),
  });
  return {
    access_token: access.secret,
    token_type: "Bearer" as const,
    expires_in: ACCESS_TOKEN_TTL_SECONDS,
    refresh_token: refresh.secret,
    scope: formatScopes(scopes),
  };
}

/** authorization_code grant: one use only, with the PKCE verifier and the same redirect. */
export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: unknown;
  resource: string | null;
}) {
  const client = await getClient(input.clientId);
  if (!client) throw new OAuthError("invalid_client", "Unknown client");

  const row = await db.query.oauthCodes.findFirst({ where: eq(oauthCodes.code_hash, hashSecret(input.code)) });
  if (!row || row.client_id !== client.client_id) throw new OAuthError("invalid_grant", "Unknown authorization code");

  // Claim the code before anything else, so two concurrent exchanges can't both succeed.
  const [claimed] = await db
    .update(oauthCodes)
    .set({ used_at: new Date() })
    .where(and(eq(oauthCodes.id, row.id), isNull(oauthCodes.used_at), gt(oauthCodes.expires_at, new Date())));
  if (!claimed.affectedRows) {
    // A replayed code may have been stolen: cut off what it was exchanged for.
    if (row.used_at) {
      await db
        .update(apiTokens)
        .set({ revoked_at: new Date() })
        .where(and(eq(apiTokens.user_id, row.user_id), eq(apiTokens.client_id, row.client_id), isNull(apiTokens.revoked_at)));
    }
    throw new OAuthError("invalid_grant", "The authorization code has expired or was already used");
  }

  if (row.redirect_uri !== input.redirectUri) throw new OAuthError("invalid_grant", "redirect_uri doesn't match");
  if (!verifyPkce(input.codeVerifier, row.code_challenge)) throw new OAuthError("invalid_grant", "code_verifier doesn't match");
  if (input.resource && row.resource && !sameResource(input.resource, row.resource)) {
    throw new OAuthError("invalid_target", "resource doesn't match the authorization request");
  }

  await assertUserMayConnect(row.user_id);
  return issueTokenPair(row.user_id, client.client_id, client.name, parseScopes(row.scopes));
}

/** refresh_token grant, with rotation: the old refresh token stops working. */
export async function refreshAccessToken(input: { refreshToken: string; clientId: string; scope: unknown }) {
  const client = await getClient(input.clientId);
  if (!client) throw new OAuthError("invalid_client", "Unknown client");

  const token = await findLiveToken(input.refreshToken, ["oauth_refresh"]);
  if (!token || token.client_id !== client.client_id) throw new OAuthError("invalid_grant", "Unknown or expired refresh token");

  const [revoked] = await db
    .update(apiTokens)
    .set({ revoked_at: new Date() })
    .where(and(eq(apiTokens.id, token.id), isNull(apiTokens.revoked_at)));
  if (!revoked.affectedRows) throw new OAuthError("invalid_grant", "Unknown or expired refresh token");

  // A refresh may narrow the scopes, never widen them.
  const granted = parseScopes(token.scopes);
  const requested = typeof input.scope === "string" ? parseScopes(input.scope) : granted;
  const scopes = granted.filter((scope) => requested.includes(scope));
  if (!scopes.length) throw new OAuthError("invalid_grant", "None of the requested scopes were granted");

  await assertUserMayConnect(token.user_id);
  return issueTokenPair(token.user_id, client.client_id, client.name, scopes);
}
