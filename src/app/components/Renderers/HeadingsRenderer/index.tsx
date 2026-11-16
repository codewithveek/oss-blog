"use client";
import { memo } from "react";
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from "@tiptap/react";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Heading node view for the editor. The heading text stays editable
 * (NodeViewContent); the id attribute is kept for in-page links.
 */
export const PenstackHeadingsRenderer = memo(function PenstackHeadingsRenderer({
  node,
}: Pick<NodeViewProps, "node">) {
  const level = Math.min(Math.max(Number(node?.attrs?.level) || 2, 1), 6) as Level;
  const tag = `h${level}` as const;

  return (
    <NodeViewWrapper as={tag} id={node?.attrs?.id || undefined}>
      <NodeViewContent<"span"> as="span" />
    </NodeViewWrapper>
  );
});
