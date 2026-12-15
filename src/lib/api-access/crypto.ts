import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Token prefixes say what a key is when someone finds one in a config file:
 * pst_ personal token, pso_ OAuth access token, psr_ OAuth refresh token,
 * psc_ authorization code.
 */
export const TOKEN_PREFIXES = {
  personal: "pst_",
  oauth_access: "pso_",
  oauth_refresh: "psr_",
  code: "psc_",
} as const;

export type TokenKind = keyof typeof TOKEN_PREFIXES;

/** A new random secret: the prefix plus 32 random bytes in base64url. */
export function generateSecret(kind: TokenKind) {
  return TOKEN_PREFIXES[kind] + randomBytes(32).toString("base64url");
}

/** Secrets are stored as their SHA-256 hash, so a database leak exposes no usable key. */
export function hashSecret(secret: string) {
  return createHash("sha256").update(secret, "utf8").digest("hex");
}

/** What a key list shows: the prefix and the first few random characters. */
export function displayPrefix(secret: string) {
  return secret.slice(0, 12);
}

/** A new public OAuth client id. */
export function generateClientId() {
  return `psk_${randomBytes(16).toString("hex")}`;
}

/**
 * PKCE S256 check (RFC 7636): the verifier, hashed with SHA-256 and
 * base64url-encoded, must equal the challenge sent when the code was asked
 * for. Verifiers are 43-128 characters from the unreserved set.
 */
export function verifyPkce(verifier: unknown, challenge: string) {
  if (typeof verifier !== "string" || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const expected = Buffer.from(createHash("sha256").update(verifier, "ascii").digest("base64url"));
  const actual = Buffer.from(challenge);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** A valid S256 challenge is 43 base64url characters (a SHA-256 digest). */
export function isValidCodeChallenge(challenge: unknown): challenge is string {
  return typeof challenge === "string" && /^[A-Za-z0-9_-]{43}$/.test(challenge);
}
