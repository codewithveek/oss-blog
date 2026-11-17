"use client";
import { LoaderCircleIcon, SearchIcon } from "lucide-react";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";
import { PostGrid } from "@/src/components/site/post-card";
import { Pagination } from "@/src/components/pagination";
import { Input } from "@/src/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useCategories } from "@/src/hooks/useCategories";
import { SEARCH_SORTS, usePostSearch } from "@/src/hooks/use-post-search";

const sortLabels: Record<(typeof SEARCH_SORTS)[number], string> = {
  relevant: "Most relevant",
  recent: "Newest",
  popular: "Most read",
};

const ALL = "__all";

export default function SearchResults() {
  const search = usePostSearch();
  const { data } = useCategories({ limit: 50, hasPostsOnly: true });
  const categories = data?.results ?? [];

  return (
    <Container className="py-12 lg:py-20">
      <PageHeader
        eyebrow="Search"
        title="Find an article"
        description="Search titles and full text across everything we've published."
        className="mx-auto text-center"
      />

      <form
        role="search"
        className="mx-auto mt-10 max-w-2xl"
        onSubmit={(event) => event.preventDefault()}
      >
        <label htmlFor="search-input" className="sr-only">
          Search articles
        </label>
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle-foreground"
          />
          <Input
            id="search-input"
            type="search"
            autoFocus
            placeholder="Search articles…"
            value={search.input}
            onChange={(event) => search.setInput(event.target.value)}
            className="h-12 pr-12 pl-12 text-base"
          />
          {search.isSearching && (
            <LoaderCircleIcon
              aria-label="Searching"
              className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin text-subtle-foreground motion-reduce:animate-none"
            />
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Select
            value={search.category || ALL}
            onValueChange={(value) => search.setCategory(value === ALL ? "" : String(value))}
          >
            <SelectTrigger aria-label="Topic" className="min-w-40">
              <SelectValue>
                {(value: string) =>
                  value === ALL ? "All topics" : categories.find((c) => c.name === value)?.name ?? value
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All topics</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.slug} value={category.name}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={search.sortBy}
            onValueChange={(value) => search.setSortBy(value as (typeof SEARCH_SORTS)[number])}
          >
            <SelectTrigger aria-label="Sort by" className="min-w-40">
              <SelectValue>{(value: (typeof SEARCH_SORTS)[number]) => sortLabels[value]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SEARCH_SORTS.map((sort) => (
                <SelectItem key={sort} value={sort}>
                  {sortLabels[sort]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </form>

      <section aria-live="polite" className="mt-12">
        {!search.query ? (
          <p className="text-center text-muted-foreground">
            Start typing to search. Try a topic, a phrase or a tool name.
          </p>
        ) : search.isError ? (
          <p className="text-center text-destructive">Search isn&apos;t working right now. Try again shortly.</p>
        ) : (
          <>
            {!search.isSearching || search.results.length ? (
              <p className="mb-8 text-sm text-muted-foreground">
                {search.total === 1 ? "1 result" : `${search.total} results`} for{" "}
                <span className="font-semibold text-foreground">“{search.query}”</span>
              </p>
            ) : null}
            <PostGrid
              posts={search.results}
              loading={search.isSearching && !search.results.length}
              emptyMessage="No articles match that search. Try fewer or different words."
            />
            <Pagination
              currentPage={search.page}
              totalPages={search.totalPages}
              onPageChange={search.setPage}
              isLoading={search.isSearching}
              className="mt-12"
            />
          </>
        )}
      </section>
    </Container>
  );
}
