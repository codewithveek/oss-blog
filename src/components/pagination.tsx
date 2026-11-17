"use client";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { getPageItems } from "@/src/lib/pagination";
import { cn } from "@/src/lib/utils";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  isLoading?: boolean;
  className?: string;
} & (
  | { onPageChange: (page: number) => void; hrefTemplate?: never }
  /** Link mode for server-rendered lists: "{page}" is replaced, e.g. "?page={page}". */
  | { hrefTemplate: string; onPageChange?: never }
);

const pageClass =
  "flex size-9 items-center justify-center rounded-lg text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

/** Previous / page numbers / next. Hidden when there is only one page. */
export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  hrefTemplate,
  isLoading = false,
  className,
}: PaginationProps) {
  if (!totalPages || totalPages <= 1) return null;
  const items = getPageItems(currentPage, totalPages);
  const hrefFor = (page: number) => hrefTemplate!.replace("{page}", String(page));
  const go = (page: number) => {
    if (!isLoading && page >= 1 && page <= totalPages && page !== currentPage) onPageChange?.(page);
  };

  const step = (page: number, label: "Previous" | "Next") => {
    const disabled = page < 1 || page > totalPages || isLoading;
    const content =
      label === "Previous" ? (
        <>
          <ArrowLeftIcon />
          <span className="max-sm:sr-only">Previous</span>
        </>
      ) : (
        <>
          <span className="max-sm:sr-only">Next</span>
          <ArrowRightIcon />
        </>
      );
    if (hrefTemplate && !disabled) {
      return (
        <Link href={hrefFor(page)} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {content}
        </Link>
      );
    }
    return (
      <Button variant="outline" size="sm" onClick={() => go(page)} disabled={disabled}>
        {content}
      </Button>
    );
  };

  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-between gap-3 border-t pt-5", className)}>
      {step(currentPage - 1, "Previous")}
      <ol className="flex items-center gap-0.5">
        {items.map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} aria-hidden className="w-9 text-center text-muted-foreground">
              …
            </li>
          ) : (
            <li key={item}>
              {hrefTemplate ? (
                <Link
                  href={hrefFor(item)}
                  aria-current={item === currentPage ? "page" : undefined}
                  aria-label={`Page ${item}`}
                  className={pageClass}
                >
                  {item}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => go(item)}
                  aria-current={item === currentPage ? "page" : undefined}
                  aria-label={`Page ${item}`}
                  className={pageClass}
                >
                  {item}
                </button>
              )}
            </li>
          )
        )}
      </ol>
      {step(currentPage + 1, "Next")}
    </nav>
  );
}
