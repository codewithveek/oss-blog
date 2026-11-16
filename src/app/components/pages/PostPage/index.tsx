"use client";
import { ArticleView } from "@/src/components/site/article/article-view";
import type { PreparedContent } from "@/src/lib/content/headings";
import { PostSelect } from "@/src/types";
import Loader from "../../Loader";
import PageWrapper from "../../PageWrapper";

export default function PostPage({
  post,
  content,
  relatedPosts,
}: {
  post: PostSelect;
  content: PreparedContent;
  relatedPosts?: PostSelect[];
}) {
  if (!post) return <Loader />;

  return (
    <PageWrapper>
      <ArticleView post={post} content={content} relatedPosts={relatedPosts} />
    </PageWrapper>
  );
}
