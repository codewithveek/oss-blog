import { PostSelect } from "@/src/types";
import { Card, CardBody, useColorModeValue } from "@chakra-ui/react";
import { NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import React, { useState } from "react";

import { MiniPostCardRenderer } from "@/src/app/components/Renderers/MiniPostCardRenderer";

import { SearchPostsComponent } from "./SearchPostsComponent";

interface MiniPostCardProps extends NodeViewProps {
  isRendering?: boolean;
}

export const MiniPostCard: React.FC<MiniPostCardProps> = ({
  node,
  updateAttributes,
  editor,
  getPos,
}) => {
  const [customTitle, setCustomTitle] = useState(node?.attrs.customTitle || "");

  const borderColor = useColorModeValue("gray.200", "gray.700");

  const selectPost = (selectedPost: PostSelect) => {
    if (typeof getPos === "function") {
      const pos = getPos();
      if (pos === undefined) return;
      editor
        .chain()
        .focus()
        .setNodeSelection(pos)
        .command(({ tr }) => {
          tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            postIds: [selectedPost?.post_id].join(","),
          });
          return true;
        })
        .run();
    }
  };
  if (!node.attrs.postIds?.length) {
    return (
      <NodeViewWrapper>
        <Card>
          <CardBody
            border="2px"
            borderStyle="dashed"
            borderColor={borderColor}
            rounded="lg"
          >
            <SearchPostsComponent onPostSelect={selectPost} />
          </CardBody>
        </Card>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper>
      <MiniPostCardRenderer
        isEditing
        node={node}
        updateAttributes={updateAttributes}
        inputValue={customTitle}
        onInputChange={(e) => {
          setCustomTitle(e.target.value);
          updateAttributes({ customTitle: e.target.value });
        }}
      />
    </NodeViewWrapper>
  );
};
