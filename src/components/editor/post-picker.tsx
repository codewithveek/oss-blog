"use client";
import { FileTextIcon, SearchIcon } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/src/components/ui/input-group";
import { Spinner } from "@/src/components/ui/spinner";
import { usePostPicker } from "@/src/hooks/use-post-picker";
import type { PostSelect } from "@/src/types";

/** Searches published posts and reports the one picked. */
export function PostPicker({
  onSelect,
  exclude,
  autoFocus,
}: {
  onSelect: (post: NonNullable<PostSelect>) => void;
  exclude?: string[];
  autoFocus?: boolean;
}) {
  const { input, setInput, query, results, isSearching, isError } = usePostPicker({ exclude });

  return (
    <div className="space-y-2">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Search published posts"
          aria-label="Search published posts"
          autoFocus={autoFocus}
        />
        {isSearching && input.trim() && (
          <InputGroupAddon align="inline-end">
            <Spinner />
          </InputGroupAddon>
        )}
      </InputGroup>

      {query && !isSearching && (
        <p className="sr-only" aria-live="polite">
          {results.length} {results.length === 1 ? "result" : "results"}
        </p>
      )}

      {isError ? (
        <p className="px-1 text-sm text-destructive">Search isn&apos;t working right now. Try again.</p>
      ) : query && !isSearching && !results.length ? (
        <p className="px-1 text-sm text-muted-foreground">No published posts match &ldquo;{query}&rdquo;.</p>
      ) : (
        results.length > 0 && (
          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {results.map((post) => (
              <li key={post.post_id}>
                <button
                  type="button"
                  onClick={() => onSelect(post)}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {post.featured_image?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- thumbnails from any host
                    <img src={post.featured_image.url} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <FileTextIcon className="size-4" />
                    </span>
                  )}
                  <span className="line-clamp-2 text-sm font-medium">{post.title || "Untitled"}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
