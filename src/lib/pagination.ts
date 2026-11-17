export type PageItem = number | "gap";

/**
 * Page numbers to show: first, last, and `siblings` either side of the
 * current page, with "gap" where pages are skipped. 1-based.
 * e.g. (6, 10) → [1, "gap", 5, 6, 7, "gap", 10]
 */
export function getPageItems(current: number, total: number, siblings = 1): PageItem[] {
  if (total <= 1) return total === 1 ? [1] : [];
  const page = Math.min(Math.max(current, 1), total);
  const pages = new Set([1, total]);
  for (let offset = -siblings; offset <= siblings; offset++) {
    const candidate = page + offset;
    if (candidate > 1 && candidate < total) pages.add(candidate);
  }

  const items: PageItem[] = [];
  let previous = 0;
  for (const value of [...pages].sort((a, b) => a - b)) {
    // A gap of exactly one page shows that page instead of an ellipsis.
    if (value - previous === 2) items.push(previous + 1);
    else if (value - previous > 2) items.push("gap");
    items.push(value);
    previous = value;
  }
  return items;
}
