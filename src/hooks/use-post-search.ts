"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { searchPosts, type SearchSort } from "@/src/services/site";

export const SEARCH_SORTS = ["relevant", "recent", "popular"] as const satisfies readonly SearchSort[];
const PAGE_SIZE = 12;
const DEBOUNCE_MS = 350;

/**
 * Search page state, kept in the URL (?q=&category=&sortBy=&page=) so
 * results can be shared and survive reloads. Typing is debounced before
 * it updates the URL and runs the search.
 */
export function usePostSearch() {
  const [params, setParams] = useQueryStates({
    q: parseAsString.withDefault(""),
    category: parseAsString.withDefault(""),
    sortBy: parseAsStringLiteral(SEARCH_SORTS).withDefault("relevant"),
    page: parseAsInteger.withDefault(1),
  });
  const [input, setInput] = useState(params.q);

  useEffect(() => {
    const value = input.trim();
    if (value === params.q) return;
    const timer = setTimeout(() => setParams({ q: value, page: 1 }), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [input, params.q, setParams]);

  const query = params.q.trim();
  const { data, isFetching, isError } = useQuery({
    queryKey: ["search", query, params.category, params.sortBy, params.page],
    queryFn: () =>
      searchPosts({
        q: query,
        category: params.category || undefined,
        sortBy: params.sortBy,
        page: params.page,
        limit: PAGE_SIZE,
      }),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });

  return {
    input,
    setInput,
    query,
    category: params.category,
    setCategory: (category: string) => setParams({ category: category || null, page: 1 }),
    sortBy: params.sortBy,
    setSortBy: (sortBy: SearchSort) => setParams({ sortBy, page: 1 }),
    page: params.page,
    setPage: (page: number) => {
      setParams({ page });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    results: query ? data?.data ?? [] : [],
    total: data?.meta?.total ?? 0,
    totalPages: data?.meta?.totalPages ?? 0,
    isSearching: isFetching,
    isError,
  };
}
