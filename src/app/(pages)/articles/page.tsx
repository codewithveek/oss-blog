"use client";
import { useState } from "react";
import { CategoryFilter } from "@/src/components/site/category-filter";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";
import { PostGrid } from "@/src/components/site/post-card";
import { usePosts } from "@/src/hooks";
import PageWrapper from "../../components/PageWrapper";

export default function Posts() {
  const [category, setCategory] = useState("");
  const { posts, loading, updateParams } = usePosts();

  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <PageHeader
          eyebrow="Articles"
          title="Everything we've published"
          description="Browse every article, or narrow it down by topic."
        />
        <CategoryFilter
          value={category}
          onChange={(next) => {
            setCategory(next);
            updateParams({ category: next });
          }}
          className="mt-10"
        />
        <PostGrid
          posts={posts}
          loading={loading}
          emptyMessage="No articles in this topic yet."
          className="mt-8"
        />
      </Container>
    </PageWrapper>
  );
}
