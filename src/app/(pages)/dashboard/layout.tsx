import type { ReactNode } from "react";
import type { Metadata } from "next";
import { DashboardShell } from "@/src/components/dashboard/shell";
import { getDashboardNavigation } from "@/src/lib/dashboard/nav-links";
import { getSession } from "@/src/lib/auth/next-auth";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
  robots: { index: false, follow: false, nocache: true },
};

export default async function DashLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const permissions = session?.user?.permissions ?? [];

  return (
    <DashboardShell
      items={getDashboardNavigation(permissions)}
      canCreatePost={permissions.includes("posts:create")}
    >
      {children}
    </DashboardShell>
  );
}
