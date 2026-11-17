"use client";
import { format } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import Link from "next/link";
import { DashboardPanel } from "@/src/components/dashboard/page-header";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { usePostViews } from "@/src/hooks/use-dashboard-overview";
import type { ViewsRange } from "@/src/services/analytics";

const RANGES: { value: ViewsRange; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "all", label: "All time" },
];

const SERIES = [
  { key: "total_views", label: "All views", color: "var(--primary)" },
  { key: "unique_views", label: "Unique readers", color: "var(--success)" },
] as const;

const shortDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format(date, "d MMM");
};

/** Daily article views. Needs built-in view counts to be on. */
export function ViewsChart({ enabled }: { enabled: boolean }) {
  const { range, setRange, data, isLoading, isError } = usePostViews(enabled);

  return (
    <DashboardPanel
      title="Article views"
      actions={
        enabled && (
          <Tabs value={range} onValueChange={(value) => setRange(value as ViewsRange)}>
            <TabsList>
              {RANGES.map((option) => (
                <TabsTrigger key={option.value} value={option.value} className="px-2.5">
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )
      }
    >
      {!enabled ? (
        <EmptyState>
          View counts are off.{" "}
          <Link href="/dashboard/settings?tab=analytics" className="font-semibold text-brand hover:underline">
            Turn on built-in view counts
          </Link>{" "}
          to see this chart.
        </EmptyState>
      ) : isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : isError ? (
        <EmptyState>Views couldn&apos;t be loaded.</EmptyState>
      ) : !data.length ? (
        <EmptyState>No views recorded in this period yet.</EmptyState>
      ) : (
        <>
          <ul className="mb-4 flex flex-wrap gap-4 text-sm text-muted-foreground" aria-label="Legend">
            {SERIES.map((series) => (
              <li key={series.key} className="flex items-center gap-2">
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: series.color }} />
                {series.label}
              </li>
            ))}
          </ul>
          <div className="h-72" role="img" aria-label={`Article views over the last ${range === "all" ? "period" : `${range} days`}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <defs>
                  {SERIES.map((series) => (
                    <linearGradient key={series.key} id={`fill-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={series.color} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={series.color} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="viewed_date"
                  tickFormatter={shortDate}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--subtle-foreground)", fontSize: 12 }}
                  minTickGap={24}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--subtle-foreground)", fontSize: 12 }}
                />
                <Tooltip content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} />} cursor={{ stroke: "var(--border)" }} />
                {SERIES.map((series) => (
                  <Area
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    name={series.label}
                    stroke={series.color}
                    strokeWidth={2}
                    fill={`url(#fill-${series.key})`}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </DashboardPanel>
  );
}

function ChartTooltip({ active, payload, label }: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-overlay">
      <p className="font-semibold text-foreground">{shortDate(String(label))}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="mt-1 flex items-center gap-2 text-muted-foreground">
          <span aria-hidden className="size-2 rounded-full" style={{ background: entry.color }} />
          {entry.name}: <span className="font-semibold text-foreground tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="py-16 text-center text-sm text-muted-foreground">{children}</p>;
}
