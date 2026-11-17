"use client";
import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  fetchOverviewStat,
  fetchPostViews,
  type OverviewMetric,
  type ViewsRange,
} from "@/src/services/analytics";
import { usePosts } from "./index";

const METRICS: OverviewMetric[] = ["users", "posts", "comments", "subscribers"];

/** The four headline numbers on the overview, each with its own loading state. */
export function useOverviewStats() {
  const results = useQueries({
    queries: METRICS.map((metric) => ({
      queryKey: ["overview", metric],
      queryFn: () => fetchOverviewStat(metric),
      staleTime: 60_000,
    })),
  });
  return METRICS.map((metric, index) => ({
    metric,
    stat: results[index].data,
    isLoading: results[index].isPending,
    isError: results[index].isError,
  }));
}

/** Daily article views for the chosen period. */
export function usePostViews(enabled: boolean) {
  const [range, setRange] = useState<ViewsRange>("30");
  const { data = [], isPending, isError } = useQuery({
    queryKey: ["overview", "views", range],
    queryFn: () => fetchPostViews(range),
    enabled,
  });
  return { range, setRange, data, isLoading: enabled && isPending, isError };
}

/** The five most-viewed published posts. */
export function usePopularPosts() {
  const { posts = [], loading } = usePosts({ sortBy: "popular", limit: 5 });
  return { posts, isLoading: loading };
}
