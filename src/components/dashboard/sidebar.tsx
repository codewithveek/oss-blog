"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLinkIcon,
  FileTextIcon,
  ImageIcon,
  LayoutDashboardIcon,
  MailIcon,
  MessageSquareIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PenSquareIcon,
  SettingsIcon,
  TagsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { SiteLogo } from "@/src/components/site/site-logo";
import { ThemeToggle } from "@/src/components/site/theme-toggle";
import { buttonVariants } from "@/src/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/src/components/ui/tooltip";
import type { DashboardIcon, DashboardNavItem } from "@/src/lib/dashboard/nav-links";
import { cn } from "@/src/lib/utils";
import { UserMenu } from "./user-menu";

const icons: Record<DashboardIcon, LucideIcon> = {
  overview: LayoutDashboardIcon,
  posts: FileTextIcon,
  taxonomies: TagsIcon,
  users: UsersIcon,
  media: ImageIcon,
  comments: MessageSquareIcon,
  newsletter: MailIcon,
  settings: SettingsIcon,
};

/** Dashboard navigation. `collapsed` shows icons only, with tooltips. */
export function DashboardSidebar({
  items,
  canCreatePost,
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
}: {
  items: DashboardNavItem[];
  canCreatePost: boolean;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const withTooltip = (label: string, element: React.ReactElement) =>
    collapsed ? (
      <Tooltip>
        <TooltipTrigger render={element} />
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    ) : (
      element
    );

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <div className={cn("flex items-center px-2", collapsed ? "justify-center" : "justify-between")}>
        {!collapsed && <SiteLogo />}
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
          </button>
        )}
      </div>

      {canCreatePost &&
        withTooltip(
          "New post",
          <Link
            href="/dashboard/posts/new"
            onClick={onNavigate}
            aria-label={collapsed ? "New post" : undefined}
            className={buttonVariants({ className: cn("w-full", collapsed && "px-0") })}
          >
            <PenSquareIcon />
            {!collapsed && "New post"}
          </Link>
        )}

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = icons[item.icon];
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                {withTooltip(
                  item.label,
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                      "aria-[current=page]:bg-muted aria-[current=page]:text-foreground",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    <Icon className={cn("size-5 shrink-0", active ? "text-foreground" : "text-subtle-foreground")} />
                    {!collapsed && item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("space-y-1 border-t pt-4", collapsed && "flex flex-col items-center")}>
        <div className={cn("flex items-center gap-1", collapsed ? "flex-col" : "px-1")}>
          {withTooltip(
            "View site",
            <Link
              href="/"
              target="_blank"
              aria-label="View site (opens in a new tab)"
              className={cn(
                buttonVariants({ variant: "ghost", size: collapsed ? "icon" : "sm" }),
                !collapsed && "flex-1 justify-start text-muted-foreground"
              )}
            >
              <ExternalLinkIcon />
              {!collapsed && "View site"}
            </Link>
          )}
          <ThemeToggle />
        </div>
        <UserMenu compact={collapsed} />
      </div>
    </div>
  );
}
