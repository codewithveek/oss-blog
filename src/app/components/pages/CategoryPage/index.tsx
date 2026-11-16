"use client";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";
import { PostGrid } from "@/src/components/site/post-card";
import { PostSelect } from "@/src/types";
import PageWrapper from "../../PageWrapper";

export const CategoryPage = ({
  posts,
  categoryName,
}: {
  posts: PostSelect[];
  categoryName: string;
}) => {
  // Prefer the stored category name; the URL slug is only a fallback.
  const title = posts?.[0]?.category?.name || categoryName.replace(/-/g, " ");

  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <PageHeader
          eyebrow="Topic"
          title={title}
          description={`Every article filed under ${title}.`}
          className="[&_h1]:capitalize"
        />
        <PostGrid
          posts={posts}
          emptyMessage="No articles in this topic yet."
          className="mt-12"
        />
      </Container>
    </PageWrapper>
  );
};

export default CategoryPage;
