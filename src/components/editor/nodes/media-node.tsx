"use client";
import { useState } from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Trash2Icon } from "lucide-react";
import { MediaFigure, toMediaSize, type MediaSize } from "@/src/components/content/media-figure";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover";
import { cn } from "@/src/lib/utils";
import { ToolbarButton } from "../toolbar-button";

const sizeOptions: { value: MediaSize; label: string }[] = [
  { value: "small", label: "S" },
  { value: "medium", label: "M" },
  { value: "large", label: "L" },
];

/** Image or video in the editor: the article's figure plus size, alt text and caption controls. */
export function MediaNodeView({ node, updateAttributes, deleteNode, selected, editor }: NodeViewProps) {
  const { url, type, alt, caption, width, height } = node.attrs;
  const size = toMediaSize(node.attrs.size);
  const editable = editor.isEditable;

  return (
    <NodeViewWrapper className="group/media relative my-8" data-drag-handle>
      <div
        className={cn(
          "rounded-[calc(var(--radius)+4px)] outline-offset-4 transition-[outline-color]",
          selected ? "outline-2 outline-brand" : "outline-2 outline-transparent"
        )}
      >
        <MediaFigure url={url} type={type} alt={alt} size={size} width={width} height={height} className="my-0" />
      </div>

      {editable && (
        <div
          contentEditable={false}
          className={cn(
            "absolute top-3 right-3 flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-md transition-opacity",
            selected ? "opacity-100" : "pointer-events-none opacity-0 group-hover/media:pointer-events-auto group-hover/media:opacity-100"
          )}
        >
          {sizeOptions.map((option) => (
            <ToolbarButton
              key={option.value}
              label={`${option.value[0].toUpperCase()}${option.value.slice(1)} width`}
              active={size === option.value}
              onClick={() => updateAttributes({ size: option.value })}
              className="text-xs font-semibold"
            >
              {option.label}
            </ToolbarButton>
          ))}
          {type !== "video" && <AltTextButton alt={alt} onSave={(value) => updateAttributes({ alt: value })} />}
          <ToolbarButton label="Remove" onClick={() => deleteNode()} className="hover:text-destructive">
            <Trash2Icon />
          </ToolbarButton>
        </div>
      )}

      <div contentEditable={false}>
        {editable ? (
          <input
            value={caption || ""}
            onChange={(event) => updateAttributes({ caption: event.target.value })}
            placeholder="Add a caption"
            aria-label="Caption"
            className="mt-3 w-full border-0 bg-transparent text-center text-sm text-subtle-foreground outline-none placeholder:text-subtle-foreground/60 focus:text-foreground"
          />
        ) : (
          caption && <p className="mt-3 text-center text-sm text-subtle-foreground">{caption}</p>
        )}
      </div>
    </NodeViewWrapper>
  );
}

function AltTextButton({ alt, onSave }: { alt: string; onSave: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(alt || "");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setValue(alt || "");
      }}
    >
      <PopoverTrigger
        className={cn(
          "inline-flex h-8 items-center rounded-md px-2 text-xs font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
          alt ? "text-muted-foreground" : "text-warning"
        )}
      >
        Alt
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave(value.trim());
            setOpen(false);
          }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor="media-alt" className="text-sm font-medium">
              Alt text
            </label>
            <p className="text-xs text-muted-foreground">
              Describe the image for people who can&apos;t see it.
            </p>
          </div>
          <Input id="media-alt" value={value} onChange={(event) => setValue(event.target.value)} autoFocus />
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
