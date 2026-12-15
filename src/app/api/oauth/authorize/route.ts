import { NextResponse } from "next/server";
import { checkAuthorizeRequest, redirectWith, userMayConnectApps } from "@/src/lib/api-access/authorize";
import { createAuthorizationCode } from "@/src/lib/api-access/oauth";
import { publicBaseUrl } from "@/src/lib/api-access/urls";
import { getSession } from "@/src/lib/auth/next-auth";
import { withBasePath } from "@/src/lib/base-path";

export const dynamic = "force-dynamic";

const page = (message: string, status: number) =>
  new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/**
 * Receives the decision from the consent screen. The request is checked
 * again from scratch: nothing from the form is trusted because the page
 * showed it.
 */
export async function POST(request: Request) {
  const baseUrl = publicBaseUrl(request);
  // Only the consent page on this site may submit here (the session cookie
  // is SameSite=Lax as well, so cross-site posts arrive signed out).
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(baseUrl).origin) return page("Cross-site request refused.", 403);

  const form = await request.formData();
  const params = new URLSearchParams();
  for (const [key, value] of form) if (typeof value === "string") params.append(key, value);

  const check = await checkAuthorizeRequest(params, baseUrl);
  if (check.kind === "fatal") return page(check.message, 400);
  if (check.kind === "redirect") return NextResponse.redirect(check.url, 303);
  const { request: auth } = check;

  const session = await getSession();
  if (!session?.user) {
    const retry = withBasePath(`/oauth/authorize?${params}`);
    return NextResponse.redirect(new URL(retry, baseUrl), 303);
  }

  if (params.get("decision") !== "allow") {
    return NextResponse.redirect(
      redirectWith(auth.redirectUri, { error: "access_denied", error_description: "The request was declined", state: auth.state, iss: baseUrl }),
      303
    );
  }

  const user = await userMayConnectApps(session.user.id);
  if (!user) return page("Your account can't connect apps.", 403);

  // The person may untick write access on the consent screen.
  const scopes = auth.scopes.filter((scope) => scope === "read" || params.get("allow_write") === "1");
  const code = await createAuthorizationCode({
    clientId: auth.client.client_id,
    userId: user.auth_id!,
    redirectUri: auth.redirectUri,
    codeChallenge: auth.codeChallenge,
    scopes,
    resource: auth.resource,
  });
  return NextResponse.redirect(redirectWith(auth.redirectUri, { code, state: auth.state, iss: baseUrl }), 303);
}
