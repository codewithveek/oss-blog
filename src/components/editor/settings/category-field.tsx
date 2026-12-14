"use client";
import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";
import { usePostCategory } from "@/src/hooks/use-post-settings";

const NONE = "none";

/** Category select, with a way to add a new category. */
export function CategoryField() {
  const category = usePostCategory();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  if (category.isPending) return <Skeleton className="h-10 w-full" />;
  if (category.isError) return <p className="text-sm text-destructive">Categories couldn&apos;t be loaded.</p>;

  const labels = new Map(category.categories.map((item) => [String(item.id), item.name]));

  return (
    <div className="space-y-2">
      <Select
        value={category.categoryId ? String(category.categoryId) : NONE}
        onValueChange={(value) => category.select(value === NONE ? null : Number(value))}
      >
        <SelectTrigger aria-label="Category" className="w-full">
          <SelectValue>
            {(value: string) => (value === NONE ? "No category" : labels.get(value) ?? "Unknown category")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No category</SelectItem>
          {category.categories.map((item) => (
            <SelectItem key={item.id} value={String(item.id)}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {category.canCreate &&
        (adding ? (
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (await category.create(name)) {
                setName("");
                setAdding(false);
              }
            }}
            className="flex gap-2"
          >
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="New category"
              aria-label="New category name"
              autoFocus
              maxLength={100}
            />
            <Button type="submit" size="sm" className="h-10" disabled={!name.trim() || category.isCreating}>
              {category.isCreating ? "Adding…" : "Add"}
            </Button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
          >
            <PlusIcon className="size-3.5" />
            New category
          </button>
        ))}
    </div>
  );
}
