import "server-only";
import TurndownService from "turndown";
import type { PostForPath } from "@/src/lib/queries/post-by-path";
import { generatePostUrl } from "@/src/utils";
import { getSiteUrl } from "@/src/utils/url";
import { decode } from "html-entities";
import { decodePostHtml, sanitizePostHtml } from "./sanitize";

/** Title and URL of a post referenced by an embedded post card. */
export type LinkedPost = { title: string; url: string };

type Element = HTMLElement;

const attr = (node: Node, name: string) =>
  (node as Element).getAttribute?.(name) || "";

const dataType = (node: Node) => attr(node, "data-type");

/** Makes root-relative URLs absolute so links work outside the site. */
function absoluteUrl(value: string) {
  if (!value || /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("#")) {
    return value;
  }
  try {
    return new URL(value, `${new URL(getSiteUrl()).origin}/`).toString();
  } catch {
    return value;
  }
}

function escapeTableCell(text: string) {
  return text.replace(/\|/g, "\\|").replace(/\s*\n+\s*/g, " ").trim();
}

function createConverter(linkedPosts: Map<string, LinkedPost>) {
  const service: TurndownService = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "_",
    hr: "---",
    // Editor embeds are empty <div>s carrying data attributes. Turndown sends
    // empty nodes to blankReplacement and skips custom rules, so route them
    // back to the rule written for them.
    blankReplacement: (content, node): string => {
      if (dataType(node)) {
        const rules = (service as unknown as { rules: { array: TurndownService.Rule[] } }).rules.array;
        const rule = rules.find(
          (candidate) =>
            typeof candidate.filter === "function" &&
            candidate.filter(node as HTMLElement, service.options)
        );
        if (rule?.replacement) return rule.replacement(content, node, service.options);
      }
      return (node as unknown as { isBlock?: boolean }).isBlock ? "\n\n" : "";
    },
  });

  // Tight lists: "- item" with one space, no blank lines between items.
  // Editor list items wrap their text in <p>, which turndown would space out.
  service.addRule("listItem", {
    filter: "li",
    replacement: (content, node) => {
      const parent = node.parentNode as Element | null;
      const prefix =
        parent?.nodeName === "OL"
          ? `${Number(parent.getAttribute("start") || 1) + Array.prototype.indexOf.call(parent.children, node)}. `
          : "- ";
      const text = content
        .replace(/^\n+|\n+$/g, "")
        .replace(/\n{2,}/g, "\n")
        .replace(/\n/g, `\n${" ".repeat(prefix.length)}`);
      return `${prefix}${text}${node.nextSibling ? "\n" : ""}`;
    },
  });

  service.addRule("fencedCodeWithLanguage", {
    filter: (node) => node.nodeName === "PRE",
    replacement: (_content, node) => {
      const code = (node as Element).querySelector("code");
      const language =
        attr(node, "language") ||
        (attr(code as Node, "class").match(/language-([\w-]+)/)?.[1] ?? "");
      const text = (code?.textContent ?? node.textContent ?? "").replace(/\n$/, "");
      const fence = text.includes("```") ? "````" : "```";
      return `\n\n${fence}${language}\n${text}\n${fence}\n\n`;
    },
  });

  // Callouts keep their meaning as a labelled quote: "> **Warning:** ...".
  service.addRule("callout", {
    filter: (node) =>
      node.nodeName === "BLOCKQUOTE" &&
      !!attr(node, "variant") &&
      attr(node, "variant") !== "plain",
    replacement: (content, node) => {
      const variant = attr(node, "variant");
      const label = variant.charAt(0).toUpperCase() + variant.slice(1);
      const body = `**${label}:** ${content.trim()}`;
      return `\n\n${body.replace(/^/gm, "> ")}\n\n`;
    },
  });

  service.addRule("youtubeEmbed", {
    filter: (node) => dataType(node) === "penstack-youtube-embed",
    replacement: (_content, node) => {
      const id = attr(node, "videoid");
      if (!id) return "";
      const title = attr(node, "title") || "Watch on YouTube";
      return `\n\n[Video: ${title}](https://www.youtube.com/watch?v=${encodeURIComponent(id)})\n\n`;
    },
  });

  service.addRule("tweetEmbed", {
    filter: (node) => dataType(node) === "penstack-twitter-embed",
    replacement: (_content, node) => {
      const id = attr(node, "tweetid");
      if (!id) return "";
      const username = attr(node, "username") || "i";
      const caption = attr(node, "caption");
      const link = `[Post on X${username !== "i" ? ` by @${username}` : ""}](https://x.com/${username}/status/${id})`;
      return `\n\n${caption ? `> ${caption}\n>\n> ` : ""}${link}\n\n`;
    },
  });

  service.addRule("postCards", {
    filter: (node) => dataType(node) === "post-card",
    replacement: (_content, node) => {
      const links = attr(node, "postids")
        .split(",")
        .map((id) => linkedPosts.get(id.trim()))
        .filter((post): post is LinkedPost => !!post);
      if (!links.length) return "";
      const heading = attr(node, "customtitle") || "Related";
      const items = links.map((post) => `- [${post.title}](${post.url}.md)`);
      return `\n\n**${heading}:**\n\n${items.join("\n")}\n\n`;
    },
  });

  service.addRule("mediaBlock", {
    filter: (node) => dataType(node) === "media",
    replacement: (_content, node) => {
      const url = absoluteUrl(attr(node, "url"));
      if (!url) return "";
      const alt = attr(node, "alt");
      return attr(node, "type") === "video"
        ? `\n\n[Video${alt ? `: ${alt}` : ""}](${url})\n\n`
        : `\n\n![${alt}](${url})\n\n`;
    },
  });

  // The page renders its own contents list; agents don't need a copy.
  service.addRule("dropTableOfContents", {
    filter: (node) => dataType(node) === "table-of-contents",
    replacement: () => "",
  });

  service.addRule("absoluteLinks", {
    filter: (node) => node.nodeName === "A" && !!attr(node, "href"),
    replacement: (content, node) => {
      const text = content.trim() || attr(node, "href");
      return `[${text}](${absoluteUrl(attr(node, "href"))})`;
    },
  });

  service.addRule("absoluteImages", {
    filter: "img",
    replacement: (_content, node) => {
      const src = absoluteUrl(attr(node, "src"));
      return src ? `![${attr(node, "alt")}](${src})` : "";
    },
  });

  // GitHub-flavoured tables; turndown's core leaves tables as raw HTML.
  service.addRule("table", {
    filter: "table",
    replacement: (_content, node) => {
      const rows = Array.from((node as Element).querySelectorAll("tr")).map(
        (row) =>
          Array.from(row.querySelectorAll("th, td")).map((cell) =>
            escapeTableCell(service.turndown((cell as Element).innerHTML))
          )
      );
      if (!rows.length) return "";
      const width = Math.max(...rows.map((row) => row.length));
      const pad = (row: string[]) => [...row, ...Array(width - row.length).fill("")];
      const [header, ...body] = rows.map(pad);
      const lines = [
        `| ${header.join(" | ")} |`,
        `| ${header.map(() => "---").join(" | ")} |`,
        ...body.map((row) => `| ${row.join(" | ")} |`),
      ];
      return `\n\n${lines.join("\n")}\n\n`;
    },
  });

  return service;
}

/** Page chrome that means nothing outside the browser. */
const PAGE_ONLY_TAGS = ["script", "style", "noscript", "svg", "nav", "aside", "form", "button", "dialog", "template"];

/**
 * Converts a rendered page to Markdown for agents: keeps the <main> content
 * (falling back to <body>), drops navigation, forms and scripts, and adds the
 * page title and URL as front matter. Returns "" when nothing is left.
 */
export function htmlPageToMarkdown(html: string, url: string) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  const main =
    html.match(/<main[^>]*>([\s\S]*)<\/main>/i)?.[1] ??
    html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ??
    "";

  const withoutChrome = PAGE_ONLY_TAGS.reduce(
    (current, tag) =>
      current.replace(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, "gi"), ""),
    main
  );
  const body = createConverter(new Map())
    .turndown(sanitizePostHtml(withoutChrome))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!body) return "";

  const decodedTitle = decode(title);
  return [
    ["---", `title: ${yamlString(decodedTitle)}`, `url: ${yamlString(url)}`, "---"].join("\n"),
    body,
  ]
    .join("\n\n")
    .concat("\n");
}

type ListedPost = {
  title?: string | null;
  summary?: string | null;
  published_at?: Date | string | null;
  created_at?: Date | string | null;
  author?: { name?: string | null } | null;
  category?: { name?: string | null } | null;
};

/**
 * A listing page (home, all articles, a topic) as Markdown: a title, an
 * optional intro, and one line per article linking to its Markdown twin.
 */
export function postListToMarkdown({
  title,
  description,
  url,
  posts,
  getUrl,
}: {
  title: string;
  description?: string | null;
  url: string;
  posts: ListedPost[];
  getUrl: (post: ListedPost) => string;
}) {
  const lines = posts.map((post) => {
    const date = post.published_at || post.created_at;
    const meta = [
      post.author?.name,
      post.category?.name,
      date && new Date(date).toISOString().slice(0, 10),
    ]
      .filter(Boolean)
      .join(", ");
    const summary = post.summary?.replace(/\s+/g, " ").trim();
    return `- [${post.title || "Untitled"}](${getUrl(post)}.md)${meta ? ` (${meta})` : ""}${summary ? `: ${summary}` : ""}`;
  });

  return [
    ["---", `title: ${yamlString(title)}`, `url: ${yamlString(url)}`, "---"].join("\n"),
    `# ${title}`,
    description ? `> ${description}` : "",
    lines.length ? lines.join("\n") : "_No articles yet._",
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

/** Post-card ids referenced in a post body, for resolving titles up front. */
export function getLinkedPostIds(html: string) {
  return [...html.matchAll(/postids="([^"]*)"/g)].flatMap((match) =>
    match[1].split(",").map((id) => id.trim()).filter(Boolean)
  );
}

function yamlString(value: string) {
  return JSON.stringify(value);
}

/**
 * Renders a post as a self-contained Markdown document: YAML front matter
 * with the metadata an agent needs to cite it, then the title, summary and
 * body. Input HTML is sanitized first, like the HTML page.
 */
export function postToMarkdown(
  post: PostForPath,
  linkedPosts: Map<string, LinkedPost> = new Map()
) {
  const html = decodePostHtml(post.content);
  const body = createConverter(linkedPosts)
    .turndown(html)
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const published = post.published_at || post.created_at;
  const frontMatter = [
    "---",
    `title: ${yamlString(post.title || "")}`,
    post.summary && `description: ${yamlString(post.summary)}`,
    `url: ${yamlString(generatePostUrl(post))}`,
    post.author?.name && `author: ${yamlString(post.author.name)}`,
    published && `published: ${new Date(published).toISOString()}`,
    post.updated_at && `updated: ${new Date(post.updated_at).toISOString()}`,
    post.category?.name && `category: ${yamlString(post.category.name)}`,
    post.tags?.length &&
      `tags: [${post.tags.map((tag) => yamlString(tag.name)).join(", ")}]`,
    post.reading_time && `reading_time_minutes: ${post.reading_time}`,
    "---",
  ].filter(Boolean);

  // Many posts open with their summary; don't repeat it.
  const summary = post.summary?.trim();
  const showSummary = !!summary && !body.startsWith(summary);

  return [
    frontMatter.join("\n"),
    `# ${post.title || "Untitled"}`,
    showSummary ? `> ${summary}` : "",
    body,
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}
