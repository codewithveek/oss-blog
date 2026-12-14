"use client";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { usePostSlug } from "@/src/hooks/use-post-editor";
import { usePostUrl } from "@/src/hooks/use-post-settings";

/** The post's address, editable. Published posts get a warning that old links will break. */
export function UrlField() {
  const slug = usePostSlug();
  const url = usePostUrl();
  const shown = url ? url.replace(/^https?:\/\//, "") : slug.slug;

  if (!slug.isEditing) {
    return (
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground" title={shown}>
          {shown}
        </p>
        <Button variant="ghost" size="sm" onClick={slug.startEditing}>
          Edit
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        slug.save();
      }}
      className="space-y-2"
    >
      <Input
        value={slug.draft}
        onChange={(event) => slug.setDraft(event.target.value)}
        aria-label="Post URL"
        aria-invalid={!!slug.error}
        autoFocus
        spellCheck={false}
        autoComplete="off"
        className="font-mono text-xs"
      />
      {slug.error && <p className="text-xs text-destructive">{slug.error}</p>}
      {slug.isPublished && (
        <p className="flex gap-1.5 text-xs text-warning">
          <TriangleAlertIcon className="mt-px size-3.5 shrink-0" />
          This post is live. Links to the old address will stop working.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Save
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={slug.cancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
