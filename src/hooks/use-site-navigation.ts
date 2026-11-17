"use client";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { parseTutorialVideos } from "@/src/lib/content/tutorials";

/**
 * Main navigation links. Sections that depend on content (tutorials) only
 * appear when they have something to show.
 */
export function useSiteNavigation() {
  const settings = useSiteConfig();
  const tutorials = settings.tutorialVideos;
  const hasTutorials = tutorials?.enabled !== false && parseTutorialVideos(tutorials?.value).length > 0;

  return [
    { label: "Home", href: "/" },
    { label: "Articles", href: "/articles" },
    ...(hasTutorials ? [{ label: "Tutorials", href: "/resources/tutorials" }] : []),
    { label: "Newsletter", href: "/newsletter" },
  ];
}
