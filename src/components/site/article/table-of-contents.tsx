"use client";
import { useActiveHeading } from "@/src/hooks/use-active-heading";
import type { ContentHeading } from "@/src/lib/content/headings";
import { cn } from "@/src/lib/utils";

/** In-page navigation that highlights the section currently being read. */
export function TableOfContents({
  headings,
  className,
}: {
  headings: ContentHeading[];
  className?: string;
}) {
  const activeId = useActiveHeading(headings.map((heading) => heading.id));

  if (!headings.length) return null;
  const topLevel = Math.min(...headings.map((heading) => heading.level));

  return (
    <nav aria-label="Contents" className={className}>
      <h2 className="text-sm font-semibold text-subtle-foreground">Contents</h2>
      <ul className="mt-3 space-y-1">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              aria-current={activeId === heading.id ? "location" : undefined}
              className={cn(
                "block rounded-md py-2 pr-3 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:bg-surface aria-[current]:font-semibold aria-[current]:text-foreground",
                heading.level > topLevel ? "pl-6" : "pl-3"
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
