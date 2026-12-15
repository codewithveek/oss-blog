import "server-only";
import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";
import { postToMarkdown } from "@/src/lib/content/markdown";
import { decodePostHtml } from "@/src/lib/content/sanitize";
import { actorCan, type ApiActor, type ApiScope } from "@/src/lib/api-access/scopes";
import { createMedia, findMediaByUrl, getMedia, listMedia } from "@/src/lib/media";
import { downloadRemoteFile, RemoteFileError } from "@/src/lib/media/fetch-remote";
import { MEDIA_TYPES } from "@/src/lib/media/filters";
import { mediaFromStoredFile } from "@/src/lib/media/upload-record";
import { uploadFolder } from "@/src/lib/media/upload-rules";
import {
  createPost,
  resolveCategory,
  resolveTagNames,
  setPostTags,
  updatePost,
  type ManageResult,
} from "@/src/lib/posts/manage";
import { getLinkedPosts } from "@/src/lib/queries/linked-posts";
import { getPlainPost } from "@/src/lib/queries/post";
import { getSettings } from "@/src/lib/queries/settings";
import { getUploader, isStorageConfigured, STORAGE_NOT_CONFIGURED } from "@/src/lib/storage";
import type { TPermissions } from "@/src/types";
import { generatePostUrl } from "@/src/utils";
import { toStoredContent } from "./content";
import { canEdit, canReadPost, findPost, listCategories, listPostsFor, listTags } from "./queries";

const text = (value: string): CallToolResult => ({ content: [{ type: "text", text: value }] });
const json = (value: unknown): CallToolResult => text(JSON.stringify(value, null, 2));
const error = (message: string): CallToolResult => ({ isError: true, content: [{ type: "text", text: message }] });

/** Why a call isn't allowed, or null when it is. */
function denied(actor: ApiActor, scope: ApiScope, permission?: TPermissions) {
  if (!actor.scopes.includes(scope)) {
    return error(
      scope === "write"
        ? "This connection is read-only. Reconnect with write access, or create a key with write access in the dashboard."
        : "This connection can't read the blog."
    );
  }
  if (permission && !actorCan(actor, scope, permission)) {
    return error(`Your role on this blog doesn't allow this (needs ${permission}).`);
  }
  return null;
}

const idOrSlug = z
  .union([z.string().min(1), z.number().int().positive()])
  .describe("The post's numeric id, its post_id (uuid) or its slug");

const contentFields = {
  content: z
    .string()
    .max(500_000)
    .optional()
    .describe("The article body. Markdown by default (GitHub-flavoured); don't repeat the title as a heading."),
  content_format: z.enum(["markdown", "html"]).default("markdown").describe("Format of content"),
  summary: z.string().max(500).optional().describe("Short description shown in listings and search results"),
  slug: z
    .string()
    .max(255)
    .optional()
    .describe("URL segment, lowercase words joined by dashes. Made from the title when left out."),
  category: z.union([z.string(), z.number()]).optional().describe("Category id, slug or name (see list_categories)"),
  tags: z
    .array(z.string().min(1).max(100))
    .max(20)
    .optional()
    .describe("Tag names. Replaces the post's tags; missing tags are created when your role allows it."),
  visibility: z.enum(["public", "private"]).optional().describe("Private posts are only visible in the dashboard"),
  featured_image_id: z.number().int().positive().nullable().optional().describe("Media id of the cover image (see list_media, upload_media_from_url)"),
  allow_comments: z.boolean().optional(),
};

/** Post fields an AI app most often needs to refer back to a post. */
function postSummary(post: {
  id: number;
  post_id: string;
  title: string | null;
  slug: string;
  status: string | null;
  visibility?: string | null;
  scheduled_at?: Date | null;
  published_at?: Date | null;
  updated_at?: Date | null;
}, baseUrl: string, url?: string) {
  return {
    id: post.id,
    post_id: post.post_id,
    title: post.title,
    slug: post.slug,
    status: post.scheduled_at && post.status === "draft" ? "scheduled" : post.status,
    visibility: post.visibility,
    scheduled_at: post.scheduled_at ?? null,
    published_at: post.published_at ?? null,
    updated_at: post.updated_at ?? null,
    ...(url && { url }),
    edit_url: `${baseUrl}/dashboard/posts/edit/${post.post_id}`,
  };
}

/**
 * The blog's MCP server for one person, acting through one key. Built per
 * request: every tool checks the key's scopes and the person's role.
 */
export function createBlogMcpServer({ actor, baseUrl }: { actor: ApiActor; baseUrl: string }) {
  const server = new McpServer(
    { name: "penstack-blog", title: "Penstack blog", version: "1.0.0" },
    {
      instructions:
        "Tools for reading and writing posts on this blog as the signed-in author. " +
        "Write post bodies in Markdown. New posts are drafts unless you publish them; " +
        "ask the user before publishing or deleting. Use list_categories and list_tags to reuse existing taxonomy.",
    }
  );

  const actorPost = { id: actor.userId, permissions: actor.permissions };

  /** Category and tag inputs to ids, with readable errors. */
  async function resolveTaxonomy(input: { category?: string | number; tags?: string[] }) {
    let categoryId: number | undefined;
    if (input.category !== undefined && input.category !== "") {
      const category = await resolveCategory(input.category);
      if (!category) return { error: `No category "${input.category}". Use list_categories to see them.` } as const;
      categoryId = category.id;
    }
    let tagIds: number[] | undefined;
    if (input.tags) {
      const { ids, missing } = await resolveTagNames(input.tags, { create: actor.permissions.includes("tags:create") });
      if (missing.length) return { error: `These tags don't exist and your role can't create tags: ${missing.join(", ")}` } as const;
      tagIds = ids;
    }
    return { categoryId, tagIds } as const;
  }

  async function savedPostResult(result: ManageResult<unknown>, postId: number, verb: string) {
    if (!result.ok) return error(result.message);
    const post = await findPost(postId);
    if (!post) return error("The post was saved but couldn't be read back.");
    return json({ message: `Post ${verb}.`, post: postSummary(post, baseUrl, generatePostUrl(post)) });
  }

  server.registerTool(
    "get_site_info",
    {
      title: "Get blog and account info",
      description: "The blog's name, address and description, who you're signed in as, and what you're allowed to do.",
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const settings = await getSettings();
      const can = (permission: TPermissions, scope: ApiScope = "write") => actorCan(actor, scope, permission);
      return json({
        site: { name: settings.siteName?.value, description: settings.siteDescription?.value, url: baseUrl },
        signed_in_as: { name: actor.name, email: actor.email },
        access: actor.scopes,
        you_can: {
          create_posts: can("posts:create"),
          edit_others_posts: can("posts:edit"),
          publish_posts: can("posts:publish"),
          delete_posts: can("posts:delete"),
          create_tags: can("tags:create"),
          upload_media: can("media:upload"),
          browse_media: can("media:read", "read"),
        },
      });
    }
  );

  server.registerTool(
    "list_posts",
    {
      title: "List posts",
      description:
        "Posts on the blog, most recently updated first. Includes your drafts; other people's drafts only if your role can edit them.",
      inputSchema: z.object({
        status: z.enum(["any", "draft", "published", "scheduled", "deleted"]).default("any"),
        search: z.string().max(100).optional().describe("Words in the title or summary"),
        category: z.string().max(100).optional().describe("Category slug or name"),
        mine: z.boolean().default(false).describe("Only posts you wrote"),
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      const blocked = denied(actor, "read");
      if (blocked) return blocked;
      const result = await listPostsFor(actor, args);
      return json({
        ...result,
        posts: result.posts.map((post) => ({
          ...postSummary(post, baseUrl),
          summary: post.summary,
          category: post.category?.name ?? null,
          author: post.author?.name ?? null,
          mine: post.author_id === actor.userId,
        })),
      });
    }
  );

  server.registerTool(
    "get_post",
    {
      title: "Read a post",
      description: "One post with its metadata and full body, as Markdown (default) or HTML.",
      inputSchema: z.object({ post: idOrSlug, format: z.enum(["markdown", "html"]).default("markdown") }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ post: ref, format }) => {
      const blocked = denied(actor, "read");
      if (blocked) return blocked;
      const post = await findPost(ref);
      if (!post || !canReadPost(actor, post)) return error(`No post "${ref}" that you can read.`);
      const meta = {
        ...postSummary(post, baseUrl, generatePostUrl(post)),
        summary: post.summary,
        category: post.category ? { id: post.category.id, name: post.category.name } : null,
        tags: post.tags.map((tag) => tag.name),
        author: post.author?.name ?? null,
        featured_image: post.featured_image?.url ?? null,
        allow_comments: post.allow_comments,
      };
      const html = decodePostHtml(post.content);
      const body =
        format === "html"
          ? html
          : postToMarkdown(post, new Map(Object.entries(await getLinkedPosts(html))));
      return {
        content: [
          { type: "text", text: JSON.stringify(meta, null, 2) },
          { type: "text", text: body },
        ],
      };
    }
  );

  server.registerTool(
    "create_post",
    {
      title: "Create a post",
      description:
        "Creates a post as you. It's a draft unless status is 'published' (needs permission to publish). Returns its id and links.",
      inputSchema: z.object({
        title: z.string().min(1).max(255),
        ...contentFields,
        status: z.enum(["draft", "published"]).default("draft"),
        scheduled_at: z.iso.datetime({ offset: true }).optional().describe("Publish automatically at this time (ISO 8601), keeping it a draft until then"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async (args) => {
      const blocked = denied(actor, "write", "posts:create");
      if (blocked) return blocked;
      const taxonomy = await resolveTaxonomy(args);
      if ("error" in taxonomy) return error(taxonomy.error!);
      if (args.featured_image_id && !(await getMedia(args.featured_image_id))) return error(`No media with id ${args.featured_image_id}.`);

      const result = await createPost(actorPost, {
        title: args.title,
        content: args.content ? toStoredContent(args.content, args.content_format) : undefined,
        summary: args.summary,
        slug: args.slug,
        category_id: taxonomy.categoryId ?? null,
        status: args.scheduled_at ? "draft" : args.status,
        visibility: args.visibility,
        featured_image_id: args.featured_image_id ?? null,
        scheduled_at: args.scheduled_at ?? null,
      });
      if (!result.ok) return error(result.message);
      if (taxonomy.tagIds) await setPostTags(result.data.id, taxonomy.tagIds);
      if (args.allow_comments !== undefined) await updatePost(actorPost, result.data, { allow_comments: args.allow_comments });
      return savedPostResult(result, result.data.id, args.scheduled_at ? "scheduled" : args.status === "published" ? "published" : "saved as a draft");
    }
  );

  server.registerTool(
    "update_post",
    {
      title: "Update a post",
      description:
        "Changes the fields you pass and leaves the rest. Content replaces the whole body: read the post first when editing part of it.",
      inputSchema: z.object({
        post: idOrSlug,
        title: z.string().min(1).max(255).optional(),
        ...contentFields,
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ post: ref, ...args }) => {
      const blocked = denied(actor, "write");
      if (blocked) return blocked;
      const post = await findPost(ref);
      if (!post || !canReadPost(actor, post)) return error(`No post "${ref}" that you can read.`);
      if (!canEdit(actor, post)) return error("You can only edit your own posts.");
      const taxonomy = await resolveTaxonomy(args);
      if ("error" in taxonomy) return error(taxonomy.error!);
      if (args.featured_image_id && !(await getMedia(args.featured_image_id))) return error(`No media with id ${args.featured_image_id}.`);

      const stored = await getPlainPost(post.post_id);
      if (!stored) return error(`No post "${ref}".`);
      const update = {
        ...(args.title !== undefined && { title: args.title }),
        ...(args.content !== undefined && { content: toStoredContent(args.content, args.content_format) }),
        ...(args.summary !== undefined && { summary: args.summary }),
        ...(args.slug !== undefined && { slug: args.slug }),
        ...(taxonomy.categoryId !== undefined && { category_id: taxonomy.categoryId }),
        ...(args.visibility !== undefined && { visibility: args.visibility }),
        ...(args.featured_image_id !== undefined && { featured_image_id: args.featured_image_id }),
        ...(args.allow_comments !== undefined && { allow_comments: args.allow_comments }),
      };
      if (!Object.keys(update).length && !taxonomy.tagIds) return error("Nothing to change: pass at least one field.");
      const result = Object.keys(update).length ? await updatePost(actorPost, stored, update) : ({ ok: true, data: null } as const);
      if (result.ok && taxonomy.tagIds) await setPostTags(stored.id, taxonomy.tagIds);
      return savedPostResult(result, stored.id, "updated");
    }
  );

  server.registerTool(
    "publish_post",
    {
      title: "Publish or schedule a post",
      description: "Publishes a post now, or schedules it when publish_at is given. Ask the user before publishing.",
      inputSchema: z.object({
        post: idOrSlug,
        publish_at: z.iso.datetime({ offset: true }).optional().describe("Publish automatically at this time (ISO 8601) instead of now"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ post: ref, publish_at }) => {
      const blocked = denied(actor, "write", "posts:publish");
      if (blocked) return blocked;
      const post = await findPost(ref);
      if (!post || !canReadPost(actor, post)) return error(`No post "${ref}" that you can read.`);
      if (!canEdit(actor, post)) return error("You can only publish your own posts.");
      if (post.status === "deleted") return error("This post is in the bin. Restore it in the dashboard first.");
      if (!post.title?.trim()) return error("Give the post a title before publishing it.");
      if (publish_at && new Date(publish_at).getTime() <= Date.now()) return error("publish_at must be in the future.");

      const stored = await getPlainPost(post.post_id);
      if (!stored) return error(`No post "${ref}".`);
      const result = await updatePost(
        actorPost,
        stored,
        publish_at ? { status: "draft", scheduled_at: publish_at } : { status: "published", scheduled_at: null }
      );
      return savedPostResult(result, stored.id, publish_at ? `scheduled for ${publish_at}` : "published");
    }
  );

  server.registerTool(
    "unpublish_post",
    {
      title: "Unpublish a post",
      description: "Turns a published or scheduled post back into a draft. It disappears from the public blog.",
      inputSchema: z.object({ post: idOrSlug }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ post: ref }) => {
      const blocked = denied(actor, "write");
      if (blocked) return blocked;
      const post = await findPost(ref);
      if (!post || !canReadPost(actor, post)) return error(`No post "${ref}" that you can read.`);
      if (!canEdit(actor, post)) return error("You can only unpublish your own posts.");
      const stored = await getPlainPost(post.post_id);
      if (!stored) return error(`No post "${ref}".`);
      const result = await updatePost(actorPost, stored, { status: "draft", scheduled_at: null });
      return savedPostResult(result, stored.id, "moved back to drafts");
    }
  );

  server.registerTool(
    "delete_post",
    {
      title: "Move a post to the bin",
      description: "Moves a post to the bin. It can be restored from the dashboard. Always confirm with the user first.",
      inputSchema: z.object({ post: idOrSlug }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ post: ref }) => {
      const blocked = denied(actor, "write");
      if (blocked) return blocked;
      const post = await findPost(ref);
      if (!post || !canReadPost(actor, post)) return error(`No post "${ref}" that you can read.`);
      const stored = await getPlainPost(post.post_id);
      if (!stored) return error(`No post "${ref}".`);
      const result = await updatePost(actorPost, stored, { status: "deleted" });
      if (!result.ok) return error(result.message);
      return json({ message: "Post moved to the bin.", post: postSummary({ ...stored, status: "deleted" }, baseUrl) });
    }
  );

  server.registerTool(
    "list_categories",
    {
      title: "List categories",
      description: "All categories, with how many published posts each has.",
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const blocked = denied(actor, "read");
      if (blocked) return blocked;
      const rows = await listCategories();
      return json(rows.map((row) => ({ ...row, posts: Number(row.posts) })));
    }
  );

  server.registerTool(
    "list_tags",
    {
      title: "List tags",
      description: "Tags on the blog, alphabetically. Search to narrow them down.",
      inputSchema: z.object({
        search: z.string().max(100).optional(),
        limit: z.number().int().min(1).max(200).default(100),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ search, limit }) => {
      const blocked = denied(actor, "read");
      if (blocked) return blocked;
      return json(await listTags(search, limit));
    }
  );

  server.registerTool(
    "list_media",
    {
      title: "List media",
      description: "Files in the media library, newest first. Use an id as a post's featured_image_id, or a url in a post body.",
      inputSchema: z.object({
        search: z.string().max(100).optional().describe("Words in the file name"),
        type: z.enum(MEDIA_TYPES).optional(),
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ search, type, page, limit }) => {
      const blocked = denied(actor, "read", "media:read");
      if (blocked) return blocked;
      const result = await listMedia({ search, type, page, limit, sortBy: "created_at", sortOrder: "desc" });
      return json({
        ...result.meta,
        media: result.data.map((item) => ({
          id: item.id,
          name: item.name,
          url: item.url,
          type: item.type,
          alt_text: item.alt_text,
          width: item.width,
          height: item.height,
        })),
      });
    }
  );

  server.registerTool(
    "upload_media_from_url",
    {
      title: "Add media from a URL",
      description:
        "Copies a public image, video, audio or document file into the blog's media library and returns its id and url. " +
        "Only use files the user has the right to publish.",
      inputSchema: z.object({
        url: z.url({ protocol: /^https?$/ }).describe("A public http(s) address of the file"),
        name: z.string().max(120).optional(),
        alt_text: z.string().max(255).optional().describe("Describes the image for people using screen readers"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ url, name, alt_text }) => {
      const blocked = denied(actor, "write", "media:upload");
      if (blocked) return blocked;
      if (!isStorageConfigured()) return error(STORAGE_NOT_CONFIGURED);

      let file;
      try {
        file = await downloadRemoteFile(url);
      } catch (reason) {
        return error(reason instanceof RemoteFileError ? reason.message : "That file couldn't be copied.");
      }
      const filename = name?.trim() || file.filename;
      const stored = await getUploader().upload(file.body, {
        folder: uploadFolder(),
        filename,
        contentType: file.contentType,
      });
      const record = mediaFromStoredFile({ ...stored, contentType: stored.contentType || file.contentType }, { name: filename });
      if (!record) {
        await getUploader().delete(stored.storageKey || stored.id).catch(() => {});
        return error("That file type isn't allowed.");
      }
      const existing = await findMediaByUrl(record.url);
      const media = existing ?? (await createMedia({ ...record, alt_text: alt_text ?? "" }));
      if (!media) return error("The file was stored but couldn't be added to the library.");
      return json({ id: media.id, url: media.url, type: media.type, name: media.name });
    }
  );

  return server;
}
