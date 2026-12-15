"use client";
import { useId } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  KeyRoundIcon,
  PlugIcon,
  PlusIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import {
  DashboardPageHeader,
  DashboardPanel,
} from "@/src/components/dashboard/page-header";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  KEY_EXPIRY_OPTIONS,
  useApiAccess,
  useNewKeyForm,
} from "@/src/hooks/use-api-access";
import { CopyBlock, McpSetupGuide } from "./mcp-setup";

const ago = (value: string | null) =>
  value ? formatDistanceToNow(new Date(value), { addSuffix: true }) : "never";
const accessLabel = (scopes: string) =>
  scopes.split(" ").includes("write") ? "Read and write" : "Read only";

export function AiAccessPage({
  mcpUrl,
  siteSlug,
}: {
  mcpUrl: string;
  siteSlug: string;
}) {
  const access = useApiAccess();

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="AI & MCP"
        description="Connect AI apps like Claude to this blog, so they can read your posts and draft, edit and publish for you."
      />

      <DashboardPanel
        title="MCP server URL"
        description="Paste this into any app that supports remote MCP servers."
      >
        <CopyBlock label="MCP server URL" value={mcpUrl} />
        <p className="mt-3 text-sm text-muted-foreground">
          Apps act as you and can never do more than your role allows. New posts
          are drafts unless you ask the app to publish.
        </p>
      </DashboardPanel>

      <DashboardPanel title="Set up an app">
        <McpSetupGuide mcpUrl={mcpUrl} siteSlug={siteSlug} />
      </DashboardPanel>

      <DashboardPanel
        title="Connected apps"
        description="Apps you signed in to with this blog. Disconnecting stops them at once."
        bodyClassName="p-0"
      >
        {access.isLoading ? (
          <ListSkeleton />
        ) : access.apps.length ? (
          <ul className="divide-y">
            {access.apps.map((app) => (
              <li
                key={app.client_id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <PlugIcon
                  aria-hidden
                  className="hidden size-5 shrink-0 text-muted-foreground sm:block"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {app.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {accessLabel(app.scopes)} · connected {ago(app.created_at)}{" "}
                    · last used {ago(app.last_used_at)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => access.setDisconnecting(app)}
                >
                  Disconnect
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyRow>No apps connected yet.</EmptyRow>
        )}
      </DashboardPanel>

      <DashboardPanel
        title="Personal keys"
        description="For apps and scripts that can't sign in. Treat a key like a password."
        actions={
          <Button size="sm" onClick={access.openCreate}>
            <PlusIcon />
            Create key
          </Button>
        }
        bodyClassName="p-0"
      >
        {access.isLoading ? (
          <ListSkeleton />
        ) : access.keys.length ? (
          <ul className="divide-y">
            {access.keys.map((key) => (
              <li
                key={key.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <KeyRoundIcon
                  aria-hidden
                  className="hidden size-5 shrink-0 text-muted-foreground sm:block"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {key.name}{" "}
                    <span className="ml-1 font-mono text-xs text-muted-foreground">
                      {key.prefix}…
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {accessLabel(key.scopes)} · last used{" "}
                    {ago(key.last_used_at)} ·{" "}
                    {key.expires_at
                      ? `expires ${ago(key.expires_at)}`
                      : "never expires"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => access.setRevoking(key)}
                >
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyRow>
            {access.isError ? "Your keys couldn't be loaded." : "No keys yet."}
          </EmptyRow>
        )}
      </DashboardPanel>

      <CreateKeyDialog access={access} />

      <ConfirmDialog
        open={!!access.revoking}
        onOpenChange={(open) => !open && access.setRevoking(null)}
        title={`Revoke "${access.revoking?.name}"?`}
        description="Apps and scripts using this key will stop working straight away. This can't be undone."
        confirmLabel="Revoke key"
        pendingLabel="Revoking…"
        isPending={access.isRevoking}
        onConfirm={access.revokeKey}
      />
      <ConfirmDialog
        open={!!access.disconnecting}
        onOpenChange={(open) => !open && access.setDisconnecting(null)}
        title={`Disconnect ${access.disconnecting?.name}?`}
        description="The app loses access straight away. You can connect it again later by signing in from the app."
        confirmLabel="Disconnect"
        pendingLabel="Disconnecting…"
        isPending={access.isDisconnecting}
        onConfirm={access.disconnectApp}
      />
    </div>
  );
}

function CreateKeyDialog({
  access,
}: {
  access: ReturnType<typeof useApiAccess>;
}) {
  return (
    <Dialog
      open={access.creating}
      onOpenChange={(open) => !open && access.closeCreate()}
    >
      <DialogContent className="sm:max-w-md">
        {access.newSecret ? (
          <>
            <DialogHeader>
              <DialogTitle>Copy your new key</DialogTitle>
              <DialogDescription>
                This is the only time it&apos;s shown. Store it somewhere safe,
                like a password manager.
              </DialogDescription>
            </DialogHeader>
            <CopyBlock label="key" value={access.newSecret} />
            <DialogFooter>
              <Button onClick={access.closeCreate}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <NewKeyForm access={access} />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Mounted each time the dialog opens, so it starts empty. */
function NewKeyForm({ access }: { access: ReturnType<typeof useApiAccess> }) {
  const form = useNewKeyForm(access.createKey);
  const id = useId();
  return (
    <form onSubmit={form.submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>Create a personal key</DialogTitle>
        <DialogDescription>
          The key acts as you, limited by your role.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input
          id={`${id}-name`}
          value={form.name}
          onChange={(event) => form.setName(event.target.value)}
          placeholder="e.g. Claude Code on my laptop"
          maxLength={100}
          autoFocus
        />
      </div>
      <label className="flex cursor-pointer gap-3 text-sm">
        <input
          type="checkbox"
          checked={form.allowWrite}
          onChange={(event) => form.setAllowWrite(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
        />
        <span>
          Allow changes
          <span className="block text-muted-foreground">
            Create, edit, publish and delete posts. Untick for read-only.
          </span>
        </span>
      </label>
      <div className="space-y-2">
        <Label htmlFor={`${id}-expiry`}>Expires</Label>
        <Select
          value={form.expiry}
          onValueChange={(value) => form.setExpiry(value as typeof form.expiry)}
        >
          <SelectTrigger id={`${id}-expiry`} className="w-full">
            <SelectValue>
              {(value: string) =>
                KEY_EXPIRY_OPTIONS.find((option) => option.value === value)
                  ?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {KEY_EXPIRY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {access.createError && (
        <p role="alert" className="flex gap-2 text-sm text-destructive">
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {access.createError}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={access.closeCreate}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!form.canSubmit || access.isCreatingKey}
        >
          {access.isCreatingKey ? "Creating…" : "Create key"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3 p-5">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-2/3" />
    </div>
  );
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-6 text-sm text-muted-foreground">{children}</p>;
}
