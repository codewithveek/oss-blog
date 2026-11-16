"use client";
import Link from "next/link";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { cn } from "@/src/lib/utils";

/** Site logo and name, linking home. Falls back to a dot mark like the design. */
export function SiteLogo({ className }: { className?: string }) {
  const settings = useSiteConfig();
  const name = settings?.siteName?.value || "Penstack";
  const logo = settings?.siteLogo?.value;
  const showName = !logo || settings?.showSiteNameWithLogo?.enabled;

  return (
    <Link
      href="/"
      aria-label={`${name} home`}
      className={cn(
        "flex items-center gap-2 rounded-md font-heading text-lg font-semibold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo URL is user-configured and may be any host
        <img src={logo} alt="" className="h-8 w-auto" />
      ) : (
        <span aria-hidden className="size-2.5 rounded-full bg-foreground" />
      )}
      {showName && <span>{name}</span>}
    </Link>
  );
}
