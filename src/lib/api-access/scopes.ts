import type { TPermissions } from "@/src/types";

/**
 * What a key may do, on top of the owner's role:
 * - read:  look at posts (drafts included), categories, tags and media
 * - write: create, edit, publish and delete posts, add tags and media
 * A key never does more than its owner's role allows.
 */
export const API_SCOPES = ["read", "write"] as const;
export type ApiScope = (typeof API_SCOPES)[number];

export const SCOPE_DESCRIPTIONS: Record<ApiScope, string> = {
  read: "Read your posts, drafts, categories, tags and media",
  write: "Create, edit, publish and delete posts, and add tags and media",
};

/** Known scopes from a space-separated string, deduplicated, in a fixed order. */
export function parseScopes(value: unknown): ApiScope[] {
  if (typeof value !== "string") return [];
  const requested = new Set(value.split(/\s+/).filter(Boolean));
  return API_SCOPES.filter((scope) => requested.has(scope));
}

export function formatScopes(scopes: readonly ApiScope[]) {
  return API_SCOPES.filter((scope) => scopes.includes(scope)).join(" ");
}

/** Writing means reading back what was written, so write always comes with read. */
export function normalizeScopes(scopes: readonly ApiScope[]): ApiScope[] {
  return scopes.includes("write") ? ["read", "write"] : scopes.includes("read") ? ["read"] : [];
}

/** Only people who can use the dashboard may create keys or connect apps. */
export const API_ACCESS_PERMISSION: TPermissions = "dashboard:access";

/** Who is acting through a key, as checked on every request. */
export type ApiActor = {
  userId: string;
  email: string;
  name: string;
  permissions: TPermissions[];
  scopes: ApiScope[];
  tokenId: number;
  clientId: string | null;
  expiresAt: Date | null;
};

/** Both the key's scope and the owner's role must allow it. */
export function actorCan(actor: Pick<ApiActor, "permissions" | "scopes">, scope: ApiScope, permission?: TPermissions) {
  return actor.scopes.includes(scope) && (!permission || actor.permissions.includes(permission));
}
