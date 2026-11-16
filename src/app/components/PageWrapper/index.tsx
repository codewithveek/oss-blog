"use client";
import { PropsWithChildren } from "react";
import { SiteFooter } from "@/src/components/site/site-footer";
import { SiteHeader } from "@/src/components/site/site-header";
import NetworkAvailabiltyCheck from "../NetworkAvailabiltyCheck";

/** Public page shell: sticky header, page content, footer. */
export default function PageWrapper({ children }: PropsWithChildren) {
  return (
    <NetworkAvailabiltyCheck>
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </NetworkAvailabiltyCheck>
  );
}
