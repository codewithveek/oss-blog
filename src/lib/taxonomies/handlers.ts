import "server-only";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/db";
import { categories, posts, postTags, tags } from "@/src/db/schemas";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { queryCategoriesWithFilters, selectCategoriesWithFilters } from "@/src/lib/queries/categories";
import { queryTagsWithFilters, selectTagsWithFilters } from "@/src/lib/queries/tags";
import { generateSlug } from "@/src/utils";

import type { TaxonomyKind } from "./kinds";
export type { TaxonomyKind };

const config = {
  categories: {
    table: categories,
    label: "Category",
    // Editing taxonomy needs the matching create permission; there is no
    // separate edit permission in the role model.
    permission: "categories:create",
    cacheTag: "queryCategoriesWithFilters",
    query: queryCategoriesWithFilters,
    freshQuery: selectCategoriesWithFilters,
  },
  tags: {
    table: tags,
    label: "Tag",
    permission: "tags:create",
    cacheTag: "queryTagsWithFilters",
    query: queryTagsWithFilters,
    freshQuery: selectTagsWithFilters,
  },
} as const;

/** Name and slug from a request body; the slug is derived from the name if empty. */
async function readInput(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const slug = generateSlug(String(body?.slug ?? "").trim() || name);
  if (!name) return { error: "Name is required" } as const;
  if (!slug) return { error: "The slug needs at least one letter or number" } as const;
  return { name: name.slice(0, 100), slug: slug.slice(0, 255) } as const;
}

async function slugTakenBy(kind: TaxonomyKind, slug: string) {
  const { table } = config[kind];
  const [row] = await db.select({ id: table.id }).from(table).where(eq(table.slug, slug)).limit(1);
  return row?.id;
}

export function taxonomyListHandler(kind: TaxonomyKind) {
  return async function GET(req: NextRequest) {
    const { searchParams } = req.nextUrl;
    try {
      // ?fresh=1 (the dashboard) skips the cache so edits show at once.
      const query = searchParams.get("fresh") === "1" ? config[kind].freshQuery : config[kind].query;
      const result = await query({
        page: Math.max(Number(searchParams.get("page")) || 1, 1),
        limit: Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 100),
        sortBy: searchParams.get("sortBy") || "name",
        // The tags query names this option `sort`.
        sort: searchParams.get("sortBy") || "name",
        hasPostsOnly: searchParams.get("hasPostsOnly") === "true",
        sortOrder: searchParams.get("sortOrder") === "asc" ? "asc" : "desc",
      });
      return NextResponse.json({ ...result, message: "Fetched successfully" });
    } catch (error) {
      console.error(`Failed to list ${kind}:`, error);
      return NextResponse.json({ data: null, error: `Failed to retrieve ${kind}` }, { status: 500 });
    }
  };
}

export function taxonomyCreateHandler(kind: TaxonomyKind) {
  const { table, label, permission, cacheTag } = config[kind];
  return async function POST(request: NextRequest) {
    return checkPermission({ requiredPermission: permission }, async () => {
      const input = await readInput(request);
      if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
      // Creating an existing slug used to succeed silently and change nothing.
      if (await slugTakenBy(kind, input.slug)) {
        return NextResponse.json({ error: `A ${label.toLowerCase()} with this slug already exists` }, { status: 409 });
      }
      const [created] = await db.insert(table).values(input).$returningId();
      revalidateTag(cacheTag, { expire: 0 });
      return NextResponse.json({ data: { id: created.id, ...input }, message: `${label} created` }, { status: 201 });
    });
  };
}

export function taxonomyItemHandlers(kind: TaxonomyKind) {
  const { table, label, permission, cacheTag } = config[kind];
  const parseId = async (props: { params: Promise<{ id: string }> }) => Number((await props.params).id);

  async function GET(_req: NextRequest, props: { params: Promise<{ id: string }> }) {
    const id = await parseId(props);
    const [item] = await db.select().from(table).where(eq(table.id, id)).limit(1);
    return item
      ? NextResponse.json({ data: item })
      : NextResponse.json({ data: null, message: `${label} not found` }, { status: 404 });
  }

  async function PUT(request: NextRequest, props: { params: Promise<{ id: string }> }) {
    const id = await parseId(props);
    return checkPermission({ requiredPermission: permission }, async () => {
      const input = await readInput(request);
      if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
      const owner = await slugTakenBy(kind, input.slug);
      if (owner && owner !== id) {
        return NextResponse.json({ error: `Another ${label.toLowerCase()} already uses this slug` }, { status: 409 });
      }
      const [result] = await db.update(table).set(input).where(eq(table.id, id));
      if (!result.affectedRows && !owner) {
        return NextResponse.json({ error: `${label} not found` }, { status: 404 });
      }
      revalidateTag(cacheTag, { expire: 0 });
      return NextResponse.json({ data: { id, ...input }, message: `${label} updated` });
    });
  }

  async function DELETE(_req: NextRequest, props: { params: Promise<{ id: string }> }) {
    const id = await parseId(props);
    return checkPermission({ requiredPermission: permission }, async () => {
      // Detach before deleting so posts don't point at a missing row.
      if (kind === "categories") {
        await db.update(posts).set({ category_id: null }).where(eq(posts.category_id, id));
      } else {
        await db.delete(postTags).where(eq(postTags.tag_id, id));
      }
      const [result] = await db.delete(table).where(eq(table.id, id));
      if (!result.affectedRows) return NextResponse.json({ error: `${label} not found` }, { status: 404 });
      revalidateTag(cacheTag, { expire: 0 });
      return NextResponse.json({ message: `${label} deleted` });
    });
  }

  return { GET, PUT, DELETE };
}
