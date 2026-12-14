"use client";
import { useState } from "react";
import { MediaPicker } from "@/src/components/dashboard/media/media-picker";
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
import { useEditorInsertDialogs } from "@/src/hooks/use-editor-tools";

const embeds = {
  youtube: {
    title: "Embed a YouTube video",
    description: "Paste the video's link from the address bar or the Share button.",
    placeholder: "https://www.youtube.com/watch?v=…",
  },
  tweet: {
    title: "Embed a post from X",
    description: "Paste the link to the post.",
    placeholder: "https://x.com/name/status/…",
  },
} as const;

/** Dialogs opened by blocks that need something first: a file or a link. */
export function EditorDialogs() {
  const { dialog, close, insertMedia, insertEmbed } = useEditorInsertDialogs();
  const embed = dialog === "youtube" || dialog === "tweet" ? dialog : null;

  return (
    <>
      <MediaPicker
        open={dialog === "media"}
        onClose={close}
        onSelect={insertMedia}
        multiple
        maxSelection={10}
        title="Add images or video"
      />
      <Dialog open={!!embed} onOpenChange={(open) => !open && close()}>
        <DialogContent className="sm:max-w-md">
          {/* Remounted per opening, so the field starts empty. */}
          {embed && <EmbedForm key={embed} kind={embed} onSubmit={(url) => insertEmbed(embed, url)} onCancel={close} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function EmbedForm({
  kind,
  onSubmit,
  onCancel,
}: {
  kind: keyof typeof embeds;
  onSubmit: (url: string) => string | null;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const copy = embeds[kind];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError(onSubmit(url));
      }}
      className="space-y-4"
    >
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5">
        <Input
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setError(null);
          }}
          placeholder={copy.placeholder}
          aria-label="Link"
          aria-invalid={!!error}
          aria-describedby={error ? "embed-error" : undefined}
          autoFocus
          inputMode="url"
          autoComplete="off"
        />
        {error && (
          <p id="embed-error" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!url.trim()}>
          Embed
        </Button>
      </DialogFooter>
    </form>
  );
}
