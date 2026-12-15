import type { Metadata } from "next";
import { headers } from "next/headers";
import { AiAccessPage } from "@/src/components/dashboard/ai/ai-access-page";
import { mcpUrl, publicBaseUrlFromHeaders } from "@/src/lib/api-access/urls";
import { requirePermission } from "@/src/lib/auth/require-permission";
import { getSettings } from "@/src/lib/queries/settings";
import { generateSlug } from "@/src/utils";

export const metadata: Metadata = { title: "AI & MCP" };

export default async function Page() {
  await requirePermission("dashboard:access");
  const [requestHeaders, settings] = await Promise.all([headers(), getSettings()]);
  return (
    <AiAccessPage
      mcpUrl={mcpUrl(publicBaseUrlFromHeaders(requestHeaders))}
      siteSlug={generateSlug(settings.siteName?.value || "").slice(0, 40)}
    />
  );
}
