"use client";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { PopularPosts } from "@/src/components/dashboard/overview/popular-posts";
import { StatCard } from "@/src/components/dashboard/overview/stat-card";
import { ViewsChart } from "@/src/components/dashboard/overview/views-chart";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { useOverviewStats } from "@/src/hooks/use-dashboard-overview";
import type { OverviewMetric } from "@/src/services/analytics";

const CARDS: Record<OverviewMetric, { label: string; href: string }> = {
  posts: { label: "Posts", href: "/dashboard/posts" },
  users: { label: "Users", href: "/dashboard/users" },
  comments: { label: "Comments", href: "/dashboard/comments" },
  subscribers: { label: "Subscribers", href: "/dashboard/newsletter" },
};

export default function Overview() {
  const stats = useOverviewStats();
  const viewsEnabled = Boolean(useSiteConfig().localPostAnalytics?.enabled);

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Overview" description="How your blog is doing this week." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ metric, stat, isLoading, isError }) => (
          <StatCard key={metric} {...CARDS[metric]} stat={stat} isLoading={isLoading} isError={isError} />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ViewsChart enabled={viewsEnabled} />
        <PopularPosts enabled={viewsEnabled} />
      </div>
    </div>
  );
}
