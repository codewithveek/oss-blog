"use client";
import { ArticleView } from "@/src/components/site/article/article-view";
import { PostSelect } from "@/src/types";
import Loader from "../../Loader";
import PageWrapper from "../../PageWrapper";

export default function PostPage({
  post,
  relatedPosts,
}: {
  post: PostSelect;
  relatedPosts?: PostSelect[];
}) {
  if (!post) return <Loader />;

  return (
    <PageWrapper>
      <ArticleView post={post} relatedPosts={relatedPosts} />
    </PageWrapper>
  );
}
