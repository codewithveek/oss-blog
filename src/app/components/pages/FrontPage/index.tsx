"use client";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { Container } from "@/src/components/site/container";
import { FeaturedPost } from "@/src/components/site/featured-post";
import { PageHeader } from "@/src/components/site/page-header";
import { PostGrid } from "@/src/components/site/post-card";
import { buttonVariants } from "@/src/components/ui/button";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { FeaturedPostType, PostSelect } from "@/src/types";
import PageWrapper from "../../PageWrapper";

interface FrontPageProps {
  featuredPost: FeaturedPostType;
  posts?: PostSelect[];
}

export default function FrontPage({ featuredPost, posts }: FrontPageProps) {
  const settings = useSiteConfig();
  // The lead story already has its own slot; don't repeat it in the grid.
  const latest = posts?.filter((post) => post?.id !== featuredPost?.id);

  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <PageHeader
          eyebrow="Blog"
          title={settings?.siteName?.value || "Latest writing"}
          description={settings?.siteDescription?.value}
          className="mx-auto text-center"
        />

        {featuredPost && (
          <section aria-label="Featured article" className="mt-12 lg:mt-16">
            <FeaturedPost post={featuredPost} />
          </section>
        )}

        <section aria-labelledby="latest-heading" className="mt-16 lg:mt-24">
          <div className="flex items-end justify-between gap-4">
            <h2
              id="latest-heading"
              className="font-heading text-2xl font-semibold text-foreground sm:text-3xl"
            >
              Latest articles
            </h2>
            <Link
              href="/articles"
              className={buttonVariants({ variant: "outline" })}
            >
              View all
              <ArrowRightIcon />
            </Link>
          </div>
          <PostGrid posts={latest} className="mt-8 lg:mt-12" />
        </section>
      </Container>
    </PageWrapper>
  );
}
