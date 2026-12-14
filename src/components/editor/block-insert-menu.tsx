"use client";
import type { Editor } from "@tiptap/react";
import { PlusIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { BLOCK_GROUPS, EDITOR_BLOCKS } from "@/src/lib/editor/blocks";
import { cn } from "@/src/lib/utils";
import { buttonVariants } from "@/src/components/ui/button";

/** "Insert" menu in the toolbar: the same blocks as the slash menu. */
export function BlockInsertMenu({ editor }: { editor: Editor }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-8 gap-1.5 px-2.5 text-muted-foreground")}
        onMouseDown={(event) => event.preventDefault()}
      >
        <PlusIcon />
        Insert
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[min(70dvh,28rem)] w-64">
        {BLOCK_GROUPS.map((group, index) => (
          <DropdownMenuGroup key={group}>
            {index > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel>{group}</DropdownMenuLabel>
            {EDITOR_BLOCKS.filter((block) => block.group === group).map((block) => {
              const Icon = block.icon;
              return (
                <DropdownMenuItem key={block.id} onClick={() => block.run(editor)}>
                  <Icon />
                  <span className="flex-1">{block.title}</span>
                  {block.shortcut && (
                    <kbd className="font-mono text-xs text-subtle-foreground">{block.shortcut}</kbd>
                  )}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
