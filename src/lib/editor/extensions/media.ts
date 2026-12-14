import { Node, ReactNodeViewRenderer } from "@tiptap/react";
import type { DOMOutputSpec } from "@tiptap/pm/model";
import { MediaNodeView } from "@/src/components/editor/nodes/media-node";
import { toMediaSize, type MediaSize } from "@/src/components/content/media-figure";

export type InsertMediaOptions = {
  url: string;
  type?: "image" | "video";
  alt?: string;
  caption?: string;
  size?: MediaSize;
  width?: number | null;
  height?: number | null;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    media: {
      insertMedia: (options: InsertMediaOptions) => ReturnType;
    };
  }
}

const numberAttr = (name: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => {
    const value = Number(element.getAttribute(name) ?? element.querySelector("img, video")?.getAttribute(name));
    return value > 0 ? value : null;
  },
});

/**
 * Image or video block. Saved as a <figure> holding the media and its
 * caption, so the HTML reads well anywhere; the attributes on the figure
 * are what the editor and the article page render from. Older posts saved
 * an empty <div data-type="media">, which still loads.
 */
export const MediaExtension = Node.create({
  name: "media",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      url: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("url") || element.querySelector("img, video")?.getAttribute("src") || null,
      },
      type: {
        default: "image",
        parseHTML: (element) =>
          element.getAttribute("type") || (element.querySelector("video") ? "video" : "image"),
      },
      alt: {
        default: "",
        parseHTML: (element) => element.getAttribute("alt") || element.querySelector("img")?.getAttribute("alt") || "",
      },
      caption: {
        default: "",
        parseHTML: (element) =>
          element.getAttribute("caption") || element.querySelector("figcaption")?.textContent || "",
      },
      size: {
        default: "large",
        parseHTML: (element) => toMediaSize(element.getAttribute("data-size") || element.getAttribute("size")),
      },
      width: numberAttr("width"),
      height: numberAttr("height"),
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-type="media"]' }, { tag: 'div[data-type="media"]' }];
  },

  renderHTML({ node }) {
    const { url, type, alt, caption, size, width, height } = node.attrs;
    const dimensions = { width: width ?? null, height: height ?? null };
    const media: DOMOutputSpec =
      type === "video"
        ? ["video", { src: url, controls: "true", preload: "metadata", playsinline: "true", ...dimensions }]
        : ["img", { src: url, alt: alt || "", loading: "lazy", ...dimensions }];
    const figure: DOMOutputSpec[] = [media];
    if (caption) figure.push(["figcaption", {}, caption]);
    return [
      "figure",
      { "data-type": "media", "data-size": size, url, type, alt, caption, ...dimensions },
      ...figure,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaNodeView);
  },

  addCommands() {
    return {
      insertMedia:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { size: "large", ...options } }),
    };
  },
});
