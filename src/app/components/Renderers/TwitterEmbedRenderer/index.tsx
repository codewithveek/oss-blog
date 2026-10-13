import { Link } from "@chakra-ui/next-js";
import {
  Box,
  useColorMode,
  Card,
  CardBody,
  Textarea,
  Stack,
  Skeleton,
  SkeletonText,
  HStack,
  SkeletonCircle,
  Text,
} from "@chakra-ui/react";
import { NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import Script from "next/script";
import { ChangeEvent, memo, useEffect, useState } from "react";
import { TwitterTweetEmbed } from "react-twitter-embed";

interface PenstackTwitterEmbedProps {
  isEditing?: boolean;
  node: Partial<NodeViewProps["node"]>;
  updateAttributes?: (attrs: Record<string, any>) => void;
}

export const PenstackTwitterEmbed: React.FC<PenstackTwitterEmbedProps> = ({
  node,
  isEditing = true,
  updateAttributes,
}) => {
  const { colorMode } = useColorMode();
  const [hasTweet, setHasTweet] = useState(true);
  const handleCaptionChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    updateAttributes?.({ caption: e.target.value });
  };

  if (!node?.attrs?.tweetId) return null;
  const content = (
    <Card maxW="full">
      <CardBody>
        <Stack spacing={2}>
          <Box>
            <TwitterTweetEmbed
              tweetId={node.attrs.tweetId}
              onLoad={(e) => {
                setHasTweet(e);
              }}
              placeholder={
                <Stack>
                  <HStack>
                    <SkeletonCircle size="10" />
                    <SkeletonText noOfLines={1} width="60%" rounded={"xl"} />
                  </HStack>
                  <SkeletonText noOfLines={4} spacing="4" rounded={"xl"} />
                  <Skeleton height="150px" mt={4} rounded={"xl"} />
                </Stack>
              }
            />
            {!hasTweet && (
              <Box>
                <Text>
                  Sorry, we couldn&apos;t load the tweet. Please try again
                  later.
                </Text>
                <Link
                  color={"brand.500"}
                  textDecor={"underline"}
                  isExternal
                  href={`https://x.com/${node.attrs?.username || "x"}/status/${node.attrs.tweetId}`}
                >
                  View tweet
                </Link>
              </Box>
            )}
            {hasTweet && isEditing && (
              <Textarea
                rows={2}
                border="none"
                borderBottom="1px solid"
                borderColor="gray.300"
                placeholder="Add caption (optional)"
                value={node.attrs.caption || ""}
                variant=""
                onChange={handleCaptionChange}
                resize="none"
              />
            )}
          </Box>

          {!isEditing && node.attrs.caption && (
            <Box fontSize="md" fontWeight="semibold">
              {node.attrs.caption}
            </Box>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
  return (
    <>
      <Script
        src="https://platform.twitter.com/widgets.js"
        async
        onLoad={() => {
          console.log("Twitter script loaded");
        }}
      />{" "}
      {isEditing ? <NodeViewWrapper>{content}</NodeViewWrapper> : content}
    </>
  );
};

PenstackTwitterEmbed.displayName = "TwitterEmbed";
