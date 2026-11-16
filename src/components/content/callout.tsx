import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  QuoteIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/src/lib/utils";

export const CALLOUT_VARIANTS = ["plain", "info", "success", "warning", "danger"] as const;
export type CalloutVariant = (typeof CALLOUT_VARIANTS)[number];

/** Each variant tints the block with one theme colour token. */
const styles: Record<CalloutVariant, { icon: LucideIcon; label: string; className: string }> = {
  plain: {
    icon: QuoteIcon,
    label: "Quote",
    className: "border-border bg-surface [--callout:var(--subtle-foreground)]",
  },
  info: {
    icon: InfoIcon,
    label: "Note",
    className: "[--callout:var(--brand)]",
  },
  success: {
    icon: CircleCheckIcon,
    label: "Tip",
    className: "[--callout:var(--success)]",
  },
  warning: {
    icon: TriangleAlertIcon,
    label: "Warning",
    className: "[--callout:var(--warning)]",
  },
  danger: {
    icon: CircleAlertIcon,
    label: "Important",
    className: "[--callout:var(--destructive)]",
  },
};

export function isCalloutVariant(value: unknown): value is CalloutVariant {
  return CALLOUT_VARIANTS.includes(value as CalloutVariant);
}

export function calloutLabel(variant: CalloutVariant) {
  return styles[variant].label;
}

/** Highlighted note inside an article: info, tip, warning, important or a plain quote. */
export function Callout({
  variant = "plain",
  children,
  className,
}: {
  variant?: CalloutVariant;
  children: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, label, className: tone } = styles[variant] ?? styles.plain;

  return (
    <aside
      role="note"
      aria-label={label}
      className={cn(
        "my-7 flex gap-3 rounded-lg border px-4 py-3.5 text-foreground",
        "border-[color-mix(in_oklab,var(--callout)_35%,transparent)] bg-[color-mix(in_oklab,var(--callout)_8%,var(--background))]",
        tone,
        className
      )}
    >
      <Icon aria-hidden className="mt-1 size-5 shrink-0 text-(--callout)" />
      <div className="min-w-0 flex-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:my-2">
        {children}
      </div>
    </aside>
  );
}
