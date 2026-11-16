import { or, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { categories, posts } from "../schemas";

/** Escapes LIKE wildcards so user input is matched literally. */
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, (character) => `\\${character}`);
}

/**
 * Case-insensitive "column contains term".
 *
 * MySQL has no ILIKE, and TiDB's default collation (utf8mb4_bin) makes LIKE
 * case-sensitive, so both sides are lower-cased explicitly.
 */
export function containsText(column: AnyColumn, term: string): SQL {
  const pattern = `%${escapeLike(term.trim().toLowerCase())}%`;
  return sql`lower(${column}) like ${pattern}`;
}

/** True when any of the columns contains the term (case-insensitive). */
export function anyContainsText(columns: AnyColumn[], term: string): SQL {
  return or(...columns.map((column) => containsText(column, term)))!;
}

/**
 * Restricts posts to one category, matched exactly by name or slug
 * (case-insensitive). Substring matching would let "Design" also match
 * "Design Systems".
 */
export function postInCategory(category: string): SQL {
  const value = category.trim().toLowerCase();
  // The subquery's columns use a literal alias: inside db.query.*.findMany,
  // Drizzle re-qualifies every column object with the outer table's alias,
  // which would turn categories.name into posts.name.
  return sql`exists (
    select 1 from ${categories} as post_category
    where post_category.id = ${posts.category_id}
      and (lower(post_category.name) = ${value} or lower(post_category.slug) = ${value})
  )`;
}
