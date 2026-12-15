import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { OAuthConsent } from "@/src/components/oauth/oauth-consent";
import { checkAuthorizeRequest, userMayConnectApps } from "@/src/lib/api-access/authorize";
import { publicBaseUrlFromHeaders } from "@/src/lib/api-access/urls";
import { getSession } from "@/src/lib/auth/next-auth";
import { getSettings } from "@/src/lib/queries/settings";

export const metadata: Metadata = { title: "Connect an app", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * OAuth consent: an AI app asks to act on the blog for the signed-in person.
 * The decision is posted to /api/oauth/authorize, which sends them back.
 */
export default async function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await props.searchParams;
  const params = new URLSearchParams(
    Object.entries(raw).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : []))
  );
  const baseUrl = publicBaseUrlFromHeaders(await headers());
  const check = await checkAuthorizeRequest(params, baseUrl);
  if (check.kind === "redirect") redirect(check.url);
  if (check.kind === "fatal") {
    return <AuthShell title="This app can't connect" description={check.message} />;
  }

  const session = await getSession();
  if (!session?.user) redirect(`/auth/signin?callbackUrl=${encodeURIComponent(`/oauth/authorize?${params}`)}`);

  const user = await userMayConnectApps(session.user.id);
  if (!user) {
    return (
      <AuthShell
        title="Your account can't connect apps"
        description="Only people who can use this blog's dashboard can connect AI apps to it. Ask an admin for access."
      />
    );
  }

  const settings = await getSettings();
  return (
    <AuthShell title={`Connect ${check.request.client.name}`}>
      <OAuthConsent
        request={check.request}
        params={Object.fromEntries(params)}
        siteName={settings.siteName?.value || "this blog"}
        user={{ name: user.name, email: user.email }}
      />
    </AuthShell>
  );
}
