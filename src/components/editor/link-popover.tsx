"use client";
import { useEffect } from "react";
import type { Editor } from "@tiptap/react";
import { LinkIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Input } from "@/src/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover";
import { useLinkEditor } from "@/src/hooks/use-editor-tools";
import { ToolbarButton } from "./toolbar-button";

/** Link button with a small form for the address. With `shortcut`, Mod+K in the editor opens it. */
export function LinkPopover({ editor, active, shortcut }: { editor: Editor; active?: boolean; shortcut?: boolean }) {
  const link = useLinkEditor(editor);
  const { onOpenChange } = link;

  useEffect(() => {
    if (!shortcut) return;
    const dom = editor.view.dom;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(true);
      }
    };
    dom.addEventListener("keydown", onKeyDown);
    return () => dom.removeEventListener("keydown", onKeyDown);
  }, [editor, shortcut, onOpenChange]);

  return (
    <Popover open={link.open} onOpenChange={link.onOpenChange}>
      <PopoverTrigger render={<ToolbarButton label={active ? "Edit link" : "Add link"} shortcut="Mod+K" active={active} />}>
        <LinkIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            link.apply();
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <label htmlFor="editor-link-href" className="text-sm font-medium">
              Link address
            </label>
            <Input
              id="editor-link-href"
              value={link.value}
              onChange={(event) => link.setValue(event.target.value)}
              placeholder="example.com or /about"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!link.error}
              aria-describedby={link.error ? "editor-link-error" : undefined}
            />
            {link.error && (
              <p id="editor-link-error" className="text-xs text-destructive">
                {link.error}
              </p>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={link.newTab} onCheckedChange={(checked) => link.setNewTab(checked === true)} />
            Open in a new tab
          </label>
          <div className="flex justify-end gap-2">
            {link.hasLink && (
              <Button type="button" variant="ghost" size="sm" onClick={link.remove}>
                Remove link
              </Button>
            )}
            <Button type="submit" size="sm">
              {link.hasLink ? "Update" : "Add link"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
