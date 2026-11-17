import { cn } from "@/src/lib/utils";

const tones = {
  success: "bg-[color-mix(in_oklab,var(--success)_14%,transparent)] text-success",
  warning: "bg-[color-mix(in_oklab,var(--warning)_16%,transparent)] text-warning",
  danger: "bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] text-destructive",
  info: "bg-[color-mix(in_oklab,var(--brand)_12%,transparent)] text-brand",
  neutral: "bg-muted text-muted-foreground",
} as const;

export type StatusTone = keyof typeof tones;

/** Small coloured pill with a dot, for statuses in tables. */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold capitalize",
        tones[tone]
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const postTones: Record<string, StatusTone> = {
  published: "success",
  draft: "neutral",
  deleted: "danger",
  scheduled: "info",
};

/** Post status, showing "scheduled" for drafts with a future publish date. */
export function PostStatusBadge({
  status,
  scheduledAt,
}: {
  status?: string | null;
  scheduledAt?: Date | string | null;
}) {
  const scheduled = status === "draft" && scheduledAt && new Date(scheduledAt) > new Date();
  const label = scheduled ? "scheduled" : status || "draft";
  return <StatusBadge tone={postTones[label] ?? "neutral"}>{label}</StatusBadge>;
}
