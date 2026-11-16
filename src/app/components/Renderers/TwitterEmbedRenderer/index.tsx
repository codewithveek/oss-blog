"use client";
import { NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { TweetEmbed } from "@/src/components/content/tweet-embed";

interface PenstackTwitterEmbedProps {
  isEditing?: boolean;
  node: Partial<NodeViewProps["node"]>;
  updateAttributes?: (attrs: Record<string, unknown>) => void;
}

/** X post block; in the editor it adds an optional caption field. */
export function PenstackTwitterEmbed({
  node,
  isEditing = true,
  updateAttributes,
}: PenstackTwitterEmbedProps) {
  const tweetId = node?.attrs?.tweetId;
  if (!tweetId) return null;

  if (!isEditing) {
    return (
      <TweetEmbed tweetId={tweetId} username={node.attrs?.username} caption={node.attrs?.caption} />
    );
  }

  return (
    <NodeViewWrapper>
      <div contentEditable={false}>
        <TweetEmbed tweetId={tweetId} username={node.attrs?.username} />
        <input
          value={node.attrs?.caption || ""}
          onChange={(event) => updateAttributes?.({ caption: event.target.value })}
          placeholder="Add a caption (optional)"
          aria-label="Post caption"
          className="-mt-5 mb-6 w-full border-0 bg-transparent text-center text-sm text-subtle-foreground outline-none placeholder:text-subtle-foreground/70 focus-visible:text-foreground"
        />
      </div>
    </NodeViewWrapper>
  );
}
