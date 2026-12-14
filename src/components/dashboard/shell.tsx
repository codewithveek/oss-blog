"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import NetworkAvailabiltyCheck from "@/src/app/components/NetworkAvailabiltyCheck";
import { SiteLogo } from "@/src/components/site/site-logo";
import { Button } from "@/src/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/src/components/ui/sheet";
import { useSidebarCollapsed } from "@/src/hooks/use-sidebar-collapsed";
import type { DashboardNavItem } from "@/src/lib/dashboard/nav-links";
import { cn } from "@/src/lib/utils";
import { DashboardSidebar } from "./sidebar";

/** Dashboard frame: fixed sidebar on desktop, drawer on mobile. */
export function DashboardShell({
  items,
  canCreatePost,
  children,
}: {
  items: DashboardNavItem[];
  canCreatePost: boolean;
  children: React.ReactNode;
}) {
  const { collapsed, toggle } = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  // The post editor lays out its own full-height workspace.
  const fullBleed = usePathname().startsWith("/dashboard/posts/edit/");

  return (
    <NetworkAvailabiltyCheck>
      <div className="min-h-dvh bg-surface text-foreground">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 hidden border-r bg-background transition-[width] duration-200 motion-reduce:transition-none lg:block",
            collapsed ? "w-[4.75rem]" : "w-72"
          )}
        >
          <DashboardSidebar
            items={items}
            canCreatePost={canCreatePost}
            collapsed={collapsed}
            onToggleCollapsed={toggle}
          />
        </aside>

        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background px-4 lg:hidden">
          <SiteLogo />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open menu" />}>
              <MenuIcon className="size-6" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0" showCloseButton={false}>
              <SheetTitle className="sr-only">Dashboard menu</SheetTitle>
              <DashboardSidebar
                items={items}
                canCreatePost={canCreatePost}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </header>

        <div
          className={cn(
            "transition-[padding] duration-200 motion-reduce:transition-none",
            collapsed ? "lg:pl-[4.75rem]" : "lg:pl-72"
          )}
        >
          <main
            className={
              fullBleed ? "w-full" : "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
            }
          >
            {children}
          </main>
        </div>
      </div>
    </NetworkAvailabiltyCheck>
  );
}
