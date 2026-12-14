"use client";
import { ChangeEvent, memo, useState } from "react";
import { PlusIcon } from "lucide-react";
import type { NodeViewProps } from "@tiptap/react";
import { PostCards } from "@/src/components/content/post-cards";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useLinkedPosts } from "@/src/hooks/use-linked-posts";
import { PostPicker } from "@/src/components/editor/post-picker";

interface MiniPostCardProps {
  isEditing?: boolean;
  node: Partial<NodeViewProps["node"]>;
  inputValue?: string;
  updateAttributes?: NodeViewProps["updateAttributes"];
  onInputChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Post-card block in the editor: an editable heading, the linked posts and
 * a way to add more. Articles render post cards from server data instead
 * (see ContentRenderer).
 */
export const MiniPostCardRenderer = memo(function MiniPostCardRenderer({
  node,
  inputValue,
  updateAttributes,
  onInputChange,
}: MiniPostCardProps) {
  const [showSearch, setShowSearch] = useState(false);
  const postIds = String(node?.attrs?.postIds || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const { data: posts = [], isPending } = useLinkedPosts(postIds);

  if (!postIds.length) return null;

  return (
    <div contentEditable={false} className="my-8 rounded-xl border bg-surface p-4 sm:p-5">
      <input
        value={inputValue ?? ""}
        onChange={onInputChange}
        placeholder="Read next"
        aria-label="Block heading"
        className="w-full border-0 bg-transparent text-sm font-semibold text-subtle-foreground outline-none focus-visible:text-foreground"
      />

      {isPending ? (
        <div className="mt-3 space-y-3" aria-hidden>
          {postIds.map((id) => (
            <div key={id} className="flex gap-4 p-2">
              <Skeleton className="size-16 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <PostCards
          posts={posts}
          className="m-0 border-0 bg-transparent p-0 [&>p]:hidden"
          onNavigate={(event) => event.preventDefault()}
        />
      )}

      {showSearch ? (
        <div className="mt-3">
          <PostPicker
            autoFocus
            exclude={postIds}
            onSelect={(post) => {
              updateAttributes?.({ postIds: [...postIds, post?.post_id].join(",") });
              setShowSearch(false);
            }}
          />
        </div>
      ) : (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowSearch(true)}>
          <PlusIcon />
          Add a post
        </Button>
      )}
    </div>
  );
});
