/**
 * Sign-in failure messages, shared by the auth server code (which throws
 * them) and the sign-in screen (which shows them). The screen only displays
 * text it recognises: the `error` query parameter is user-controllable, so
 * echoing it verbatim would let anyone put words on the sign-in page.
 */
export const AUTH_MESSAGES = {
  invalidCredentials: "Invalid credentials",
  unverifiedEmail: "Please verify your email before signing in",
  usesPassword:
    "This email is registered with a password. Log in with your email and password.",
  usesGoogle: "This email is registered with Google. Use “Sign in with Google”.",
  providerUnavailable:
    "This account uses a sign-in method that's no longer available. Contact the site owner to recover it.",
  accountNotFound: "Account not found. Please sign up.",
  accountDisabled: "This account is disabled. Contact the site owner if you think this is a mistake.",
  createFailed: "Failed to create account. Please try again later.",
} as const;

const FRIENDLY: Record<string, string> = {
  [AUTH_MESSAGES.invalidCredentials]: "That email or password isn't right.",
  CredentialsSignin: "That email or password isn't right.",
  OAuthSignin: "We couldn't reach Google. Try again.",
  OAuthCallback: "Google sign-in didn't complete. Try again.",
  OAuthCreateAccount: AUTH_MESSAGES.createFailed,
  OAuthAccountNotLinked: AUTH_MESSAGES.usesPassword,
  AccessDenied: "You don't have access to that.",
  SessionRequired: "Log in to continue.",
  Configuration: "Sign-in isn't set up correctly. Contact the site owner.",
  Verification: "This sign-in link has expired. Request a new one.",
};

const KNOWN = new Set<string>(Object.values(AUTH_MESSAGES));

/** User-facing text for a next-auth error code or one of our messages. */
export function describeAuthError(error: string | null | undefined) {
  if (!error) return null;
  if (FRIENDLY[error]) return FRIENDLY[error];
  if (KNOWN.has(error)) return error;
  return "Something went wrong while signing in. Try again.";
}
