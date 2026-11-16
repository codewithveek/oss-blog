import PostPage from "@/src/app/components/pages/PostPage";
import { PostSelect } from "@/src/types";

export default function BlogPage({
  post,
  relatedPosts,
}: {
  post: PostSelect;
  relatedPosts?: PostSelect[];
}) {
  return <PostPage post={post} relatedPosts={relatedPosts} />;
}
