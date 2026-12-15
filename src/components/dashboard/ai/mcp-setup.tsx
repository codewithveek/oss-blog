"use client";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCopyToClipboard } from "@/src/hooks/use-copy-to-clipboard";

/** A command or config snippet with a copy button. */
export function CopyBlock({ value, label }: { value: string; label: string }) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-lg border bg-surface py-3 pr-12 pl-4 font-mono text-[13px] leading-relaxed text-foreground">
        <code>{value}</code>
      </pre>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
        onClick={() => copy(value)}
        className="absolute top-2 right-2"
      >
        {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
      </Button>
    </div>
  );
}

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground marker:text-subtle-foreground">{children}</ol>;
}

const strong = "font-medium text-foreground";

/**
 * How to connect common AI apps. Apps that support OAuth only need the URL
 * and a sign-in; the rest use a personal key.
 */
export function McpSetupGuide({ mcpUrl, siteSlug }: { mcpUrl: string; siteSlug: string }) {
  const name = siteSlug || "penstack";
  return (
    <Tabs defaultValue="claude">
      <TabsList variant="line" className="w-full justify-start gap-1 overflow-x-auto border-b">
        <TabsTrigger value="claude" className="flex-none px-3">Claude</TabsTrigger>
        <TabsTrigger value="claude-code" className="flex-none px-3">Claude Code</TabsTrigger>
        <TabsTrigger value="cursor" className="flex-none px-3">Cursor</TabsTrigger>
        <TabsTrigger value="vscode" className="flex-none px-3">VS Code</TabsTrigger>
        <TabsTrigger value="other" className="flex-none px-3">Other apps</TabsTrigger>
      </TabsList>

      <TabsContent value="claude" className="space-y-3 pt-4">
        <Steps>
          <li>
            In Claude (web or desktop), open <span className={strong}>Settings → Connectors</span> and choose{" "}
            <span className={strong}>Add custom connector</span>.
          </li>
          <li>Paste the MCP server URL above and add it.</li>
          <li>
            Choose <span className={strong}>Connect</span>. You&apos;ll be asked to sign in to this blog and allow access.
          </li>
        </Steps>
      </TabsContent>

      <TabsContent value="claude-code" className="space-y-3 pt-4">
        <Steps>
          <li>Add the server, then run <code className="font-mono text-foreground">/mcp</code> in Claude Code to sign in:</li>
        </Steps>
        <CopyBlock label="command" value={`claude mcp add --transport http ${name} ${mcpUrl}`} />
        <p className="text-sm text-muted-foreground">Or use a personal key instead of signing in:</p>
        <CopyBlock
          label="command"
          value={`claude mcp add --transport http ${name} ${mcpUrl} \\\n  --header "Authorization: Bearer YOUR_KEY"`}
        />
      </TabsContent>

      <TabsContent value="cursor" className="space-y-3 pt-4">
        <Steps>
          <li>
            Add this to <span className={strong}>~/.cursor/mcp.json</span> (or <span className={strong}>.cursor/mcp.json</span> in a project).
          </li>
          <li>
            Cursor shows a <span className={strong}>Needs login</span> button in Settings → MCP; use it to sign in.
          </li>
        </Steps>
        <CopyBlock label="configuration" value={JSON.stringify({ mcpServers: { [name]: { url: mcpUrl } } }, null, 2)} />
      </TabsContent>

      <TabsContent value="vscode" className="space-y-3 pt-4">
        <Steps>
          <li>
            Add this to <span className={strong}>.vscode/mcp.json</span>, then start the server from the file. VS Code asks you to sign in.
          </li>
        </Steps>
        <CopyBlock label="configuration" value={JSON.stringify({ servers: { [name]: { type: "http", url: mcpUrl } } }, null, 2)} />
      </TabsContent>

      <TabsContent value="other" className="space-y-3 pt-4">
        <p className="text-sm text-muted-foreground">
          Any app that supports remote MCP servers over Streamable HTTP can connect. If it supports OAuth, give it the URL and sign in when
          asked. Otherwise create a personal key below and send it as a header:
        </p>
        <CopyBlock label="header" value="Authorization: Bearer YOUR_KEY" />
      </TabsContent>
    </Tabs>
  );
}
