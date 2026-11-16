import PostPage from "@/src/app/components/pages/PostPage";
import type { PreparedContent } from "@/src/lib/content/headings";
import { PostSelect } from "@/src/types";

export default function BlogPage({
  post,
  content,
  relatedPosts,
}: {
  post: PostSelect;
  content: PreparedContent;
  relatedPosts?: PostSelect[];
}) {
  return <PostPage post={post} content={content} relatedPosts={relatedPosts} />;
}
