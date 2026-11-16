"use client";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useCategories } from "@/src/hooks/useCategories";
import { cn } from "@/src/lib/utils";

/** Row of category pills. An empty value means "all categories". */
export function CategoryFilter({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (category: string) => void;
  className?: string;
}) {
  const { data, isLoading } = useCategories({ limit: 8, hasPostsOnly: true });
  const categories = data?.results ?? [];

  if (isLoading) {
    return (
      <div className={cn("flex gap-2", className)} aria-hidden>
        {[16, 24, 20, 28].map((width, index) => (
          <Skeleton
            key={index}
            className="h-9 rounded-full"
            style={{ width: `${width * 4}px` }}
          />
        ))}
      </div>
    );
  }
  if (!categories.length) return null;

  const options = [
    { label: "View all", value: "" },
    ...categories.map((category) => ({
      label: category.name,
      value: category.name,
    })),
  ];

  return (
    <div
      role="group"
      aria-label="Filter by category"
      className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className="h-9 shrink-0 rounded-full border border-transparent px-4 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-border aria-pressed:bg-surface aria-pressed:text-foreground"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
