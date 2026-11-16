"use client";
import { CheckIcon, CopyIcon } from "lucide-react";
import { FaFacebook, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useCopyToClipboard } from "@/src/hooks/use-copy-to-clipboard";
import { getShareUrl, type ShareNetwork } from "@/src/lib/content/share";
import { cn } from "@/src/lib/utils";

const networks: { id: ShareNetwork; label: string; icon: typeof FaXTwitter }[] =
  [
    { id: "x", label: "Share on X", icon: FaXTwitter },
    { id: "facebook", label: "Share on Facebook", icon: FaFacebook },
    { id: "linkedin", label: "Share on LinkedIn", icon: FaLinkedin },
  ];

/** Copy-link button plus share links for X, Facebook and LinkedIn. */
export function ShareBar({
  url,
  title,
  className,
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Button variant="outline" onClick={() => copy(url)}>
        {copied ? <CheckIcon /> : <CopyIcon />}
        <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
      </Button>
      {networks.map(({ id, label, icon: Icon }) => (
        <a
          key={id}
          href={getShareUrl(id, url, title)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className={cn(
            buttonVariants({ variant: "outline", size: "icon" }),
            "text-subtle-foreground"
          )}
        >
          <Icon className="size-5" />
        </a>
      ))}
    </div>
  );
}
