import React, { memo } from "react";
import parse, {
  domToReact,
  DOMNode,
  Element,
  HTMLReactParserOptions,
} from "html-react-parser";
import { Callout, isCalloutVariant } from "@/src/components/content/callout";
import { CodeBlock } from "@/src/components/content/code-block";
import { MediaFigure } from "@/src/components/content/media-figure";
import { PostCards } from "@/src/components/content/post-cards";
import { TweetEmbed } from "@/src/components/content/tweet-embed";
import { YouTubeEmbed } from "@/src/components/content/youtube-embed";
import type { LinkedPost } from "@/src/lib/queries/linked-posts";
import { cn } from "@/src/lib/utils";

interface ContentRendererProps {
  /** Sanitized post HTML (see lib/content/sanitize). */
  content: string;
  /** Posts referenced by post cards, resolved on the server. */
  linkedPosts?: Record<string, LinkedPost>;
  className?: string;
}

/**
 * Renders post HTML. Standard elements stay plain HTML, styled by
 * `.prose-article`; Penstack's custom blocks (code, callouts, embeds, post
 * cards) become components.
 */
export const ContentRenderer: React.FC<ContentRendererProps> = memo(
  ({ content, linkedPosts = {}, className }) => {
    const options: HTMLReactParserOptions = {
      replace: (domNode) => {
        if (!(domNode instanceof Element) || !domNode.attribs) return;
        const attrs = domNode.attribs;
        const children = () => domToReact(domNode.children as DOMNode[], options);

        // Code arrives highlighted from the server; keep its markup and add
        // the header with the language and a copy button.
        if (domNode.name === "pre") {
          const code = domNode.children.find(
            (child): child is Element => child instanceof Element && child.name === "code"
          );
          if (code) {
            const language =
              attrs["data-language"] ||
              attrs.language ||
              (code.attribs.class || "").match(/language-([\w+#-]+)/)?.[1] ||
              "";
            return (
              <CodeBlock language={language} code={textContent(code)}>
                <code className={code.attribs.class}>
                  {domToReact(code.children as DOMNode[], options)}
                </code>
              </CodeBlock>
            );
          }
        }

        switch (attrs["data-type"]) {
          case "media": {
            // New posts store a <figure> with the media inside; older ones an
            // empty <div> carrying the attributes. Both render from attributes.
            const url = attrs.url || findMediaSrc(domNode);
            return url ? (
              <MediaFigure
                url={url}
                type={attrs.type}
                alt={attrs.alt}
                caption={attrs.caption}
                size={attrs["data-size"] || attrs.size}
                width={attrs.width}
                height={attrs.height}
              />
            ) : (
              <></>
            );
          }
          case "post-card": {
            const posts = (attrs.postids || "")
              .split(",")
              .map((id) => linkedPosts[id.trim()])
              .filter((post): post is LinkedPost => !!post);
            return <PostCards title={attrs.customtitle} posts={posts} />;
          }
          case "penstack-youtube-embed":
            return attrs.videoid ? (
              <YouTubeEmbed videoId={attrs.videoid} title={attrs.title} />
            ) : (
              <></>
            );
          case "penstack-twitter-embed":
            return attrs.tweetid ? (
              <TweetEmbed tweetId={attrs.tweetid} username={attrs.username} caption={attrs.caption} />
            ) : (
              <></>
            );
          case "table-of-contents":
            // The article page has its own contents list.
            return <></>;
        }

        // Plain quotes use the prose style; coloured variants become callouts.
        const variant = attrs.variant || attrs["data-variant"];
        if (domNode.name === "blockquote" && variant !== "plain" && isCalloutVariant(variant)) {
          return <Callout variant={variant}>{children()}</Callout>;
        }

        if (domNode.name === "table") {
          return (
            <div className="prose-table">
              <table>{children()}</table>
            </div>
          );
        }

        if (domNode.name === "a") {
          const external = attrs.target === "_blank";
          return (
            <a
              href={attrs.href}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
            >
              {children()}
            </a>
          );
        }

        if (domNode.name === "img") {
          return (
            // eslint-disable-next-line @next/next/no-img-element -- post images come from arbitrary hosts
            <img src={attrs.src} alt={attrs.alt || ""} loading="lazy" />
          );
        }
      },
    };

    return <div className={cn("prose-article", className)}>{parse(content, options)}</div>;
  }
);
ContentRenderer.displayName = "ContentRenderer";

/** The src of the first image or video inside a node. */
function findMediaSrc(node: Element): string | undefined {
  for (const child of node.children) {
    if (!(child instanceof Element)) continue;
    if ((child.name === "img" || child.name === "video") && child.attribs.src) return child.attribs.src;
    const found = findMediaSrc(child);
    if (found) return found;
  }
}

/** Plain text of a parsed node, e.g. the code inside a highlighted block. */
function textContent(node: DOMNode): string {
  if ("data" in node && typeof node.data === "string") return node.data;
  if ("children" in node && Array.isArray(node.children)) {
    return (node.children as DOMNode[]).map(textContent).join("");
  }
  return "";
}
