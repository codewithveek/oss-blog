"use client";
import { forwardRef } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/src/components/ui/tooltip";
import { cn } from "@/src/lib/utils";

type ToolbarButtonProps = Omit<React.ComponentProps<"button">, "ref"> & {
  label: string;
  /** Keyboard shortcut shown in the tooltip, e.g. "Mod+B". */
  shortcut?: string;
  /** Pressed state for toggles such as bold. */
  active?: boolean;
};

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** "Mod+Shift+B" as ⌘⇧B on a Mac and Ctrl+Shift+B elsewhere. */
export function formatShortcut(shortcut: string) {
  if (!isMac()) return shortcut.replace("Mod", "Ctrl");
  return shortcut
    .replace("Mod", "⌘")
    .replace("Shift", "⇧")
    .replace("Alt", "⌥")
    .replaceAll("+", "");
}

/**
 * Square icon button for editor toolbars. It never takes focus from the
 * editor on click, so the selection it acts on stays put.
 */
export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(function ToolbarButton(
  { label, shortcut, active, className, children, onMouseDown, ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            ref={ref}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onMouseDown={(event) => {
              event.preventDefault();
              onMouseDown?.(event);
            }}
            className={cn(
              "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4",
              active && "bg-muted text-foreground",
              className
            )}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut && <span className="text-background/70">{formatShortcut(shortcut)}</span>}
      </TooltipContent>
    </Tooltip>
  );
});
