"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { BLOCK_GROUPS, type EditorBlock } from "@/src/lib/editor/blocks";
import { cn } from "@/src/lib/utils";

export type SlashMenuProps = {
  items: EditorBlock[];
  query: string;
  onSelect: (block: EditorBlock) => void;
};

export type SlashMenuHandle = { onKeyDown: (event: KeyboardEvent) => boolean };

/**
 * The "/" menu. Keyboard focus stays in the editor; this list follows the
 * arrow keys through the handle the suggestion plugin calls.
 */
export const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(function SlashMenu(
  { items, query, onSelect },
  ref
) {
  const [active, setActive] = useState({ index: 0, query });
  const listRef = useRef<HTMLDivElement>(null);
  // A new query starts again at the top, without an effect resetting state.
  const activeIndex = active.query === query ? Math.min(active.index, Math.max(items.length - 1, 0)) : 0;
  const select = (index: number) => setActive({ index, query });

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (event) => {
      if (!items.length) return false;
      if (event.key === "ArrowDown") {
        select((activeIndex + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        select((activeIndex - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        onSelect(items[activeIndex]);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return (
      <div className="z-50 w-72 rounded-xl border bg-popover p-3 text-sm text-muted-foreground shadow-lg">
        No blocks match &ldquo;{query}&rdquo;
      </div>
    );
  }

  // Grouped while browsing; a flat ranked list once you type.
  const sections = query
    ? [{ group: null, blocks: items }]
    : BLOCK_GROUPS.map((group) => ({ group, blocks: items.filter((item) => item.group === group) })).filter(
        (section) => section.blocks.length
      );
  let position = -1;

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Insert a block"
      className="z-50 max-h-80 w-72 overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
    >
      {sections.map(({ group, blocks }) => (
        <div key={group ?? "results"} role="group" aria-label={group ?? "Results"}>
          {group && (
            <div className="px-2 pt-2 pb-1 text-xs font-medium text-subtle-foreground">{group}</div>
          )}
          {blocks.map((block) => {
            position += 1;
            const index = position;
            const Icon = block.icon;
            const selected = index === activeIndex;
            return (
              <button
                key={block.id}
                type="button"
                role="option"
                aria-selected={selected}
                data-index={index}
                // Keep focus (and the selection) in the editor.
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => select(index)}
                onClick={() => onSelect(block)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left",
                  selected && "bg-muted"
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{block.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{block.description}</span>
                </span>
                {block.shortcut && (
                  <kbd className="font-mono text-xs text-subtle-foreground">{block.shortcut}</kbd>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
});
