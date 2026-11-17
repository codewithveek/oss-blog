import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageWrapper from "@/src/app/components/PageWrapper";
import { Container } from "@/src/components/site/container";
import { NewsletterForm } from "@/src/components/site/newsletter-form";
import { PostGrid } from "@/src/components/site/post-card";
import { Pagination } from "@/src/components/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import { getInitials } from "@/src/lib/content/post";
import { getPublicAuthor } from "@/src/lib/queries/authors";
import { getPosts } from "@/src/lib/queries/posts";
import type { PostSelect } from "@/src/types";

const PAGE_SIZE = 12;

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { username } = await props.params;
  const author = await getPublicAuthor(username);
  if (!author) return {};
  const description = author.bio || `Articles by ${author.name}.`;
  return {
    title: author.name,
    description,
    alternates: { canonical: `/author/${author.username}` },
    openGraph: {
      title: author.name,
      description,
      type: "profile",
      images: author.avatar ? [{ url: author.avatar }] : undefined,
    },
  };
}

export default async function AuthorPage(props: Props) {
  const [{ username }, { page: pageParam }] = await Promise.all([props.params, props.searchParams]);
  const author = await getPublicAuthor(username);
  if (!author) notFound();

  const page = Math.max(Number(pageParam) || 1, 1);
  const { data, meta } = await getPosts({
    authorId: author.auth_id as string,
    page,
    limit: PAGE_SIZE,
  });

  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <header className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
          <Avatar className="size-24 sm:size-28">
            {author.avatar && <AvatarImage src={author.avatar} alt="" />}
            <AvatarFallback className="text-2xl">{getInitials(author.name)}</AvatarFallback>
          </Avatar>
          <div className="max-w-2xl">
            {author.title && (
              <p className="text-sm font-semibold text-brand lg:text-base">{author.title}</p>
            )}
            <h1 className="mt-1 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
              {author.name}
            </h1>
            <p className="mt-1 text-sm text-subtle-foreground">@{author.username}</p>
            {author.bio && (
              <p className="mt-4 text-lg text-pretty text-muted-foreground">{author.bio}</p>
            )}
          </div>
        </header>

        <section aria-labelledby="author-posts" className="mt-16 border-t pt-12">
          <h2 id="author-posts" className="font-heading text-2xl font-semibold text-foreground">
            Articles by {author.name}
            {meta.total > 0 && (
              <span className="ml-2 text-base font-normal text-subtle-foreground">({meta.total})</span>
            )}
          </h2>
          <PostGrid
            posts={data as PostSelect[]}
            showAuthor={false}
            emptyMessage={`${author.name} hasn't published anything yet.`}
            className="mt-8"
          />
          <Pagination
            currentPage={page}
            totalPages={meta.totalPages}
            hrefTemplate="?page={page}"
            className="mt-12"
          />
        </section>

        <section className="mt-16 rounded-2xl bg-surface px-6 py-10 sm:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Get new articles by email
              </h2>
              <p className="mt-2 text-muted-foreground">
                Subscribe to the newsletter. Unsubscribe anytime.
              </p>
            </div>
            <NewsletterForm className="lg:w-auto" />
          </div>
        </section>
      </Container>
    </PageWrapper>
  );
}
