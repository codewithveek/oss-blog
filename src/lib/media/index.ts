import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { medias, posts } from "@/src/db/schemas";
import { containsText } from "@/src/db/helpers/search";
import type { MediaInsert } from "@/src/types";
import type { MediaFilters, MediaUpdate } from "./filters";

export async function listMedia(filters: MediaFilters) {
  const where = and(
    filters.search ? containsText(medias.name, filters.search) : undefined,
    filters.type ? eq(medias.type, filters.type) : undefined,
    filters.folder ? eq(medias.folder, filters.folder) : undefined
  );
  const order = filters.sortOrder === "asc" ? asc(medias[filters.sortBy]) : desc(medias[filters.sortBy]);

  const [[{ count }], data] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(medias).where(where),
    db
      .select()
      .from(medias)
      .where(where)
      .orderBy(order, desc(medias.id))
      .limit(filters.limit)
      .offset((filters.page - 1) * filters.limit),
  ]);
  const total = Number(count);
  return {
    data,
    meta: { total, page: filters.page, limit: filters.limit, totalPages: Math.ceil(total / filters.limit) },
  };
}

export async function listFolders() {
  const rows = await db
    .selectDistinct({ folder: medias.folder })
    .from(medias)
    .where(isNotNull(medias.folder))
    .orderBy(asc(medias.folder));
  return rows.map((row) => row.folder!).filter(Boolean);
}

export async function createMedia(record: MediaInsert) {
  const [{ id }] = await db.insert(medias).values(record).$returningId();
  return db.query.medias.findFirst({ where: eq(medias.id, id) });
}

export async function updateMedia(id: number, changes: MediaUpdate) {
  const [result] = await db.update(medias).set(changes).where(eq(medias.id, id));
  if (!result.affectedRows) return null;
  return db.query.medias.findFirst({ where: eq(medias.id, id) });
}

/**
 * Removes a file from the library and clears it as a cover. The file stays
 * on Cloudinary, so images already placed inside articles keep working.
 */
export async function deleteMedia(id: number) {
  return db.transaction(async (tx) => {
    // Keep updated_at as it is: published_at is derived from it, so a bump
    // would change the article's publish date.
    await tx
      .update(posts)
      .set({ featured_image_id: null, updated_at: sql`${posts.updated_at}` })
      .where(eq(posts.featured_image_id, id));
    const [result] = await tx.delete(medias).where(eq(medias.id, id));
    return result.affectedRows > 0;
  });
}

/** How many articles use a file as their cover. */
export async function countCoverUses(id: number) {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(eq(posts.featured_image_id, id));
  return Number(count);
}
