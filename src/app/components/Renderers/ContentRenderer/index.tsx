import React, { memo } from "react";
import parse, {
  domToReact,
  HTMLReactParserOptions,
  Element,
  DOMNode,
} from "html-react-parser";
import { cn } from "@/src/lib/utils";
import { MiniPostCardRenderer } from "../MiniPostCardRenderer";
import { PenstackYouTubeEmbed } from "../YoutubeEmbedRenderer";
import { PenstackTwitterEmbed } from "../TwitterEmbedRenderer";
import { PenstackCodeBlockRenderer } from "../PenstackCodeBlockRenderer";
import PenstackBlockquoteRenderer from "../PenstackBlockquoteRenderer";

interface ContentRendererProps {
  content: string;
  className?: string;
}

/**
 * Renders stored post HTML. Standard elements are left as plain HTML and
 * styled by `.prose-article`; only Penstack's custom blocks (code, callouts,
 * embeds, post cards) are swapped for React components.
 */
export const ContentRenderer: React.FC<ContentRendererProps> = memo(
  ({ content, className }) => {
    const options: HTMLReactParserOptions = {
      replace: (domNode) => {
        if (!(domNode instanceof Element) || !domNode.attribs) return;
        const children = () =>
          domToReact(domNode.children as DOMNode[], options);

        if (domNode.name === "pre") {
          const code = domNode.children.find(
            (child): child is Element =>
              child instanceof Element && child.name === "code"
          );
          if (code) {
            const language =
              domNode.attribs.language ||
              (code.attribs.class || "").replace("language-", "");
            const text =
              (code.children[0] as DOMNode & { data?: string })?.data || "";
            return <PenstackCodeBlockRenderer language={language} code={text} />;
          }
        }

        switch (domNode.attribs["data-type"]) {
          case "post-card":
            return (
              <MiniPostCardRenderer
                isEditing={false}
                node={{
                  attrs: {
                    postIds: domNode.attribs.postids,
                    customTitle: domNode.attribs.customtitle,
                  },
                }}
              />
            );
          case "penstack-youtube-embed":
            return (
              <PenstackYouTubeEmbed
                isEditing={false}
                node={{
                  attrs: {
                    videoId: domNode.attribs.videoid,
                    title: domNode.attribs.title,
                  },
                }}
              />
            );
          case "penstack-twitter-embed":
            return (
              <PenstackTwitterEmbed
                isEditing={false}
                node={{
                  attrs: {
                    tweetId: domNode.attribs.tweetid,
                    caption: domNode.attribs.caption,
                    username: domNode.attribs.username,
                  },
                }}
              />
            );
        }

        // Plain quotes use the theme's prose style; only callout variants
        // need the richer component.
        if (domNode.name === "blockquote" && domNode.attribs.variant) {
          return (
            <PenstackBlockquoteRenderer
              isEditing={false}
              node={{ attrs: { variant: domNode.attribs.variant } }}
            >
              {children()}
            </PenstackBlockquoteRenderer>
          );
        }

        if (domNode.name === "table") {
          return (
            <div className="prose-table">
              <table>{children()}</table>
            </div>
          );
        }

        if (domNode.name === "a") {
          const external = domNode.attribs.target === "_blank";
          return (
            <a
              href={domNode.attribs.href}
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
            <img
              src={domNode.attribs.src}
              alt={domNode.attribs.alt || ""}
              loading="lazy"
            />
          );
        }
      },
    };

    return (
      <div className={cn("prose-article", className)}>
        {parse(content, options)}
      </div>
    );
  }
);
ContentRenderer.displayName = "ContentRenderer";
