import type { TPermissions } from "@/src/types";

/** Icon names map to lucide icons in the sidebar (components stay client-side). */
export type DashboardIcon =
  | "overview"
  | "posts"
  | "taxonomies"
  | "users"
  | "media"
  | "comments"
  | "newsletter"
  | "ai"
  | "settings";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: DashboardIcon;
  /** Required to see the link; omitted means any dashboard user. */
  permission?: TPermissions;
}

const NAV_ITEMS: readonly DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard/overview", icon: "overview", permission: "analytics:view" },
  { label: "Posts", href: "/dashboard/posts", icon: "posts", permission: "posts:view" },
  { label: "Taxonomies", href: "/dashboard/taxonomies", icon: "taxonomies", permission: "categories:read" },
  { label: "Media", href: "/dashboard/media", icon: "media", permission: "media:read" },
  { label: "Comments", href: "/dashboard/comments", icon: "comments", permission: "comments:moderate" },
  { label: "Newsletter", href: "/dashboard/newsletter", icon: "newsletter", permission: "newsletters:read" },
  { label: "Users", href: "/dashboard/users", icon: "users", permission: "users:read" },
  { label: "AI & MCP", href: "/dashboard/ai", icon: "ai" },
  { label: "Settings", href: "/dashboard/settings", icon: "settings", permission: "settings:read" },
];

/**
 * Sidebar links the user may see. Returns new objects: the shared list is
 * never modified (the old version filtered it in place, so one user's view
 * could leak into everyone else's on the same server).
 */
export function getDashboardNavigation(permissions: readonly TPermissions[] = []) {
  return NAV_ITEMS.filter((item) => !item.permission || permissions.includes(item.permission)).map(
    (item) => ({ ...item })
  );
}

/** Permission needed for a dashboard path, matched by the longest prefix. */
export function getRoutePermission(pathname: string) {
  return [...NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.permission;
}
