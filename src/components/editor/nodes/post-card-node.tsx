"use client";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { LayoutListIcon, Trash2Icon } from "lucide-react";
import { MiniPostCardRenderer } from "@/src/app/components/Renderers/MiniPostCardRenderer";
import { PostPicker } from "../post-picker";
import { ToolbarButton } from "../toolbar-button";

/** "Related posts" block: pick posts first, then edit the heading or add more. */
export function PostCardNodeView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const hasPosts = String(node.attrs.postIds || "").trim().length > 0;

  return (
    <NodeViewWrapper className="group/cards relative" data-drag-handle>
      {hasPosts ? (
        <MiniPostCardRenderer
          isEditing
          node={node}
          updateAttributes={updateAttributes}
          inputValue={node.attrs.customTitle || ""}
          onInputChange={(event) => updateAttributes({ customTitle: event.target.value })}
        />
      ) : (
        <div contentEditable={false} className="my-8 rounded-xl border border-dashed bg-surface p-4 sm:p-5">
          <p className="mb-3 flex items-center gap-2 text-sm font-medium">
            <LayoutListIcon className="size-4 text-muted-foreground" />
            Link to related posts
          </p>
          <PostPicker autoFocus onSelect={(post) => updateAttributes({ postIds: post.post_id })} />
        </div>
      )}
      <div
        contentEditable={false}
        className={
          selected
            ? "absolute top-3 right-3"
            : "pointer-events-none absolute top-3 right-3 opacity-0 transition-opacity group-hover/cards:pointer-events-auto group-hover/cards:opacity-100"
        }
      >
        <ToolbarButton label="Remove block" onClick={() => deleteNode()} className="bg-popover shadow-sm hover:text-destructive">
          <Trash2Icon />
        </ToolbarButton>
      </div>
    </NodeViewWrapper>
  );
}
