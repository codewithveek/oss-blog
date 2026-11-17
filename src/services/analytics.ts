import axios from "axios";
import type { AggregatedPostViews } from "@/src/types";

export type OverviewMetric = "users" | "posts" | "comments" | "subscribers";

export interface OverviewStat {
  total: number;
  /** Percentage change this week against the previous week. */
  weeklyGrowth: number;
  isUp: boolean;
}

export async function fetchOverviewStat(metric: OverviewMetric) {
  const { data } = await axios.get<OverviewStat>(`/api/analytics/overview/${metric}`);
  return data;
}

export type ViewsRange = "7" | "30" | "60" | "90" | "all";

export async function fetchPostViews(range: ViewsRange) {
  const { data } = await axios.get<{ data: AggregatedPostViews[] }>(
    `/api/analytics/posts/views?timeRange=${range}`
  );
  return data.data ?? [];
}
