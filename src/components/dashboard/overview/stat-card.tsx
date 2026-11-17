import Link from "next/link";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react";
import { Skeleton } from "@/src/components/ui/skeleton";
import type { OverviewStat } from "@/src/services/analytics";
import { cn } from "@/src/lib/utils";

/** Headline number with its change against the previous week. */
export function StatCard({
  label,
  href,
  stat,
  isLoading,
  isError,
}: {
  label: string;
  href?: string;
  stat?: OverviewStat;
  isLoading: boolean;
  isError?: boolean;
}) {
  const growth = stat?.weeklyGrowth ?? 0;
  const trend = growth === 0 ? "flat" : growth > 0 ? "up" : "down";
  const TrendIcon = trend === "up" ? ArrowUpRightIcon : trend === "down" ? ArrowDownRightIcon : MinusIcon;

  return (
    <section className="rounded-xl border bg-background p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">{label}</h2>
        {href && (
          <Link href={href} className="text-sm font-semibold text-brand hover:underline">
            View
          </Link>
        )}
      </div>
      {isLoading ? (
        <>
          <Skeleton className="mt-3 h-9 w-20" />
          <Skeleton className="mt-3 h-5 w-36" />
        </>
      ) : isError || !stat ? (
        <p className="mt-3 text-sm text-muted-foreground">Couldn&apos;t load this figure.</p>
      ) : (
        <>
          <p className="mt-2 font-heading text-3xl font-semibold text-foreground tabular-nums">
            {stat.total.toLocaleString()}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                trend === "up" && "bg-[color-mix(in_oklab,var(--success)_14%,transparent)] text-success",
                trend === "down" && "bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] text-destructive",
                trend === "flat" && "bg-muted text-muted-foreground"
              )}
            >
              <TrendIcon aria-hidden className="size-3.5" />
              {Math.abs(growth)}%
            </span>
            <span>
              <span className="sr-only">{trend === "up" ? "Up" : trend === "down" ? "Down" : "No change"} </span>
              vs. previous week
            </span>
          </p>
        </>
      )}
    </section>
  );
}
