import "server-only";
import { findUserWithPermissions } from "@/src/lib/queries/get-user";
import { isValidCodeChallenge } from "./crypto";
import { clientAcceptsRedirect, getClient } from "./oauth";
import { sameResource } from "./oauth-rules";
import { API_ACCESS_PERMISSION, API_SCOPES, normalizeScopes, parseScopes, type ApiScope } from "./scopes";
import { mcpUrl } from "./urls";

/** The query parameters of an authorization request that are carried through consent. */
export const AUTHORIZE_PARAMS = [
  "response_type",
  "client_id",
  "redirect_uri",
  "code_challenge",
  "code_challenge_method",
  "state",
  "scope",
  "resource",
] as const;

export type AuthorizeRequest = {
  client: { client_id: string; name: string; client_uri: string | null };
  redirectUri: string;
  codeChallenge: string;
  state: string | null;
  scopes: ApiScope[];
  resource: string | null;
};

export type AuthorizeCheck =
  /** Can't safely send the person back to the app: show the problem here. */
  | { kind: "fatal"; message: string }
  /** The app asked for something invalid: send the error back to it. */
  | { kind: "redirect"; url: string }
  | { kind: "ok"; request: AuthorizeRequest };

/** The app's redirect address with OAuth response parameters added. */
export function redirectWith(redirectUri: string, params: Record<string, string | null | undefined>) {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
  return url.toString();
}

/**
 * Checks an authorization request. The client and redirect address are
 * checked first: until both are known good, errors are shown on the blog
 * rather than sent anywhere (an open redirect otherwise).
 */
export async function checkAuthorizeRequest(params: URLSearchParams, baseUrl: string): Promise<AuthorizeCheck> {
  const clientId = params.get("client_id") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";
  const client = clientId ? await getClient(clientId) : undefined;
  if (!client) return { kind: "fatal", message: "This app isn't registered with the blog. Try connecting again from the app." };
  if (!redirectUri || !clientAcceptsRedirect(client, redirectUri)) {
    return { kind: "fatal", message: "The app gave a return address it didn't register. For your safety the request was stopped." };
  }

  const state = params.get("state");
  const back = (error: string, description: string) =>
    ({
      kind: "redirect",
      url: redirectWith(redirectUri, { error, error_description: description, state, iss: baseUrl }),
    }) as const;

  if (params.get("response_type") !== "code") return back("unsupported_response_type", "Only response_type=code is supported");
  const challenge = params.get("code_challenge");
  if (params.get("code_challenge_method") !== "S256" || !isValidCodeChallenge(challenge)) {
    return back("invalid_request", "PKCE with code_challenge_method=S256 is required");
  }
  const resource = params.get("resource");
  if (resource && !sameResource(resource, mcpUrl(baseUrl))) {
    return back("invalid_target", "This server only issues tokens for its MCP endpoint");
  }
  // No scope means everything a connection can have; unknown scopes are ignored.
  const requested = params.get("scope");
  const scopes = normalizeScopes(requested ? parseScopes(requested) : [...API_SCOPES]);
  if (!scopes.length) return back("invalid_scope", `Supported scopes: ${API_SCOPES.join(" ")}`);

  return {
    kind: "ok",
    request: {
      client: { client_id: client.client_id, name: client.name, client_uri: client.client_uri },
      redirectUri,
      codeChallenge: challenge,
      state,
      scopes,
      resource: resource || mcpUrl(baseUrl),
    },
  };
}

/** Whether a signed-in user may connect apps right now (checked fresh, not from the session). */
export async function userMayConnectApps(userId: string | undefined) {
  if (!userId) return null;
  const user = await findUserWithPermissions(userId, false);
  if (!user || user.auth_id !== userId) return null;
  if (user.account_status && user.account_status !== "active") return null;
  if (!user.permissions.includes(API_ACCESS_PERMISSION)) return null;
  return user;
}
