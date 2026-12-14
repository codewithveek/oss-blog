"use client";
import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { Input } from "@/src/components/ui/input";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Spinner } from "@/src/components/ui/spinner";
import { usePostTags } from "@/src/hooks/use-post-settings";
import { cn } from "@/src/lib/utils";

/**
 * Tags on the post as removable chips, and a search box that suggests
 * existing tags (or creates one). Arrow keys move through suggestions.
 */
export function TagsField() {
  const tags = usePostTags();
  const [active, setActive] = useState(0);
  const options = [
    ...tags.suggestions.map((tag) => ({ key: `tag-${tag.id}`, label: tag.name, pick: () => tags.add(tag) })),
    ...(tags.canCreate ? [{ key: "create", label: `Create “${tags.query}”`, pick: tags.create }] : []),
  ];
  const open = tags.input.trim().length > 0;
  const activeIndex = Math.min(active, Math.max(options.length - 1, 0));

  return (
    <div className="space-y-3">
      {tags.isPending ? (
        <Skeleton className="h-7 w-2/3" />
      ) : (
        tags.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags on this post">
            {tags.tags.map((tag) => (
              <li
                key={tag.id}
                className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-2.5 text-xs font-medium"
              >
                #{tag.name}
                <button
                  type="button"
                  onClick={() => tags.remove(tag)}
                  aria-label={`Remove tag ${tag.name}`}
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <XIcon className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )
      )}

      <div className="relative">
        <Input
          value={tags.input}
          onChange={(event) => {
            tags.setInput(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (!open || !options.length) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((activeIndex + 1) % options.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((activeIndex - 1 + options.length) % options.length);
            } else if (event.key === "Enter") {
              event.preventDefault();
              options[activeIndex]?.pick();
            } else if (event.key === "Escape") {
              tags.setInput("");
            }
          }}
          placeholder="Add a tag"
          aria-label="Add a tag"
          role="combobox"
          aria-expanded={open}
          aria-controls="post-tag-options"
          aria-activedescendant={open && options.length ? `post-tag-${options[activeIndex].key}` : undefined}
          autoComplete="off"
        />
        {open && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border bg-popover p-1 shadow-md">
            {tags.isSearching && !options.length ? (
              <p className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
                <Spinner /> Searching…
              </p>
            ) : options.length ? (
              <ul id="post-tag-options" role="listbox" aria-label="Tag suggestions">
                {options.map((option, index) => (
                  <li
                    key={option.key}
                    id={`post-tag-${option.key}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={option.pick}
                    className={cn(
                      "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                      index === activeIndex && "bg-muted"
                    )}
                  >
                    {option.key === "create" && <PlusIcon className="size-3.5 text-muted-foreground" />}
                    {option.label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">No matching tags.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
