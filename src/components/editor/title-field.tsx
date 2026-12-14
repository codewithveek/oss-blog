"use client";
import type { Editor } from "@tiptap/react";
import { usePostTitle } from "@/src/hooks/use-post-editor";

/**
 * The post title: a textarea that grows with its text. Enter (or ↓ at the
 * end) moves into the body instead of adding a line break.
 */
export function TitleField({ editor }: { editor: Editor | null }) {
  const { title, setTitle } = usePostTitle();

  return (
    <textarea
      value={title}
      onChange={(event) => setTitle(event.target.value.replace(/\s*\n+\s*/g, " "))}
      onKeyDown={(event) => {
        const atEnd = event.currentTarget.selectionStart === event.currentTarget.value.length;
        if (event.key === "Enter" || (event.key === "ArrowDown" && atEnd)) {
          event.preventDefault();
          editor?.commands.focus("start");
        }
      }}
      placeholder="Post title"
      aria-label="Post title"
      rows={1}
      maxLength={255}
      className="field-sizing-content w-full resize-none border-0 bg-transparent p-0 font-heading text-3xl leading-tight font-semibold text-foreground outline-none placeholder:text-subtle-foreground/70 sm:text-4xl"
    />
  );
}
