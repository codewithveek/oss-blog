"use client";
import { memo } from "react";
import { NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { YouTubeEmbed } from "@/src/components/content/youtube-embed";

interface PenstackYouTubeEmbedProps {
  isEditing?: boolean;
  node: Partial<NodeViewProps["node"]>;
  updateAttributes?: (attrs: Record<string, unknown>) => void;
}

/** YouTube block; in the editor it adds an optional title field. */
export const PenstackYouTubeEmbed = memo(function PenstackYouTubeEmbed({
  node,
  isEditing = true,
  updateAttributes,
}: PenstackYouTubeEmbedProps) {
  const videoId = node?.attrs?.videoId;
  if (!videoId) return null;

  if (!isEditing) return <YouTubeEmbed videoId={videoId} title={node.attrs?.title} />;

  return (
    <NodeViewWrapper>
      <div contentEditable={false}>
        <YouTubeEmbed videoId={videoId} />
        <input
          value={node.attrs?.title || ""}
          onChange={(event) => updateAttributes?.({ title: event.target.value })}
          placeholder="Add a caption (optional)"
          aria-label="Video caption"
          className="-mt-5 mb-6 w-full border-0 bg-transparent text-center text-sm text-subtle-foreground outline-none placeholder:text-subtle-foreground/70 focus-visible:text-foreground"
        />
      </div>
    </NodeViewWrapper>
  );
});
