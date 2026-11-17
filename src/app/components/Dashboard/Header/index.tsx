"use client";
import type { ReactNode } from "react";

/**
 * Former dashboard top bar. The account menu now lives in the sidebar, so
 * this only renders content a page passes in (e.g. editor actions) until
 * those pages are migrated.
 */
export default function DashHeader({ children }: { children?: ReactNode; [key: string]: unknown }) {
  if (!children) return null;
  return (
    <div className="sticky top-0 z-10 -mx-4 -mt-6 mb-6 flex items-center justify-between gap-3 border-b bg-background px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:px-8">
      {children}
    </div>
  );
}
