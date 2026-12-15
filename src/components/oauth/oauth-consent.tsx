import { CheckIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import type { AuthorizeRequest } from "@/src/lib/api-access/authorize";
import { withBasePath } from "@/src/lib/base-path";
import { SCOPE_DESCRIPTIONS } from "@/src/lib/api-access/scopes";

/** Where the app sends people back to, as a short readable name. */
function returnAddress(redirectUri: string) {
  const url = new URL(redirectUri);
  return url.protocol === "http:" || url.protocol === "https:" ? url.host : `${url.protocol}//`;
}

/**
 * The approval screen for an AI app. A plain form, so it works without
 * JavaScript and the decision always reaches the server.
 */
export function OAuthConsent({
  request,
  params,
  siteName,
  user,
}: {
  request: AuthorizeRequest;
  params: Record<string, string>;
  siteName: string;
  user: { name: string; email: string };
}) {
  const canWrite = request.scopes.includes("write");
  return (
    <form method="post" action={withBasePath("/api/oauth/authorize")} className="space-y-6">
      {Object.entries(params).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{request.client.name}</span> wants to use{" "}
        <span className="font-semibold text-foreground">{siteName}</span> as{" "}
        <span className="font-semibold text-foreground">{user.name}</span> ({user.email}).
      </p>

      <fieldset className="space-y-3 rounded-lg border border-border bg-surface p-4">
        <legend className="sr-only">What the app may do</legend>
        <p className="flex gap-3 text-sm">
          <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          {SCOPE_DESCRIPTIONS.read}
        </p>
        {canWrite && (
          <label className="flex cursor-pointer gap-3 text-sm">
            <input
              type="checkbox"
              name="allow_write"
              value="1"
              defaultChecked
              className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
            />
            <span>
              {SCOPE_DESCRIPTIONS.write}
              <span className="mt-0.5 block text-muted-foreground">Untick to connect read-only.</span>
            </span>
          </label>
        )}
        <p className="text-xs text-muted-foreground">It can never do more than your role on this blog allows.</p>
      </fieldset>

      <p className="text-xs text-muted-foreground">
        You&apos;ll be sent back to <span className="font-medium text-foreground">{returnAddress(request.redirectUri)}</span>.
        Only connect apps you trust. You can disconnect it any time in Dashboard → AI &amp; MCP.
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" name="decision" value="deny" variant="outline">
          Cancel
        </Button>
        <Button type="submit" name="decision" value="allow">
          Allow access
        </Button>
      </div>
    </form>
  );
}
