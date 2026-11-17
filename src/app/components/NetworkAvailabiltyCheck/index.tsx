"use client";
import type { ReactNode } from "react";
import { WifiIcon, WifiOffIcon } from "lucide-react";
import { useOnlineStatus } from "@/src/hooks/use-online-status";
import { cn } from "@/src/lib/utils";

/** Shows a banner while the visitor is offline, and briefly when they reconnect. */
export default function NetworkAvailabiltyCheck({ children }: { children?: ReactNode }) {
  const notice = useOnlineStatus();

  return (
    <>
      <div role="status" aria-live="polite">
        {notice && (
          <p
            className={cn(
              "flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium",
              notice === "offline"
                ? "bg-[color-mix(in_oklab,var(--destructive)_12%,var(--background))] text-destructive"
                : "bg-[color-mix(in_oklab,var(--success)_12%,var(--background))] text-success"
            )}
          >
            {notice === "offline" ? <WifiOffIcon className="size-4" /> : <WifiIcon className="size-4" />}
            {notice === "offline"
              ? "You're offline. Some content may not load."
              : "You're back online."}
          </p>
        )}
      </div>
      {children}
    </>
  );
}
