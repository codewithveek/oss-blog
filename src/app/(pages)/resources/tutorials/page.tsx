import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TutorialsPage from "@/src/app/components/pages/resources/Tutorials";
import { parseTutorialVideos } from "@/src/lib/content/tutorials";
import { getSettings } from "@/src/lib/queries/settings";

export const metadata: Metadata = { title: "Video tutorials" };

export default async function Tutorials() {
  const settings = await getSettings();
  // The section is off when disabled in settings.
  if (settings.tutorialVideos?.enabled === false) notFound();
  return <TutorialsPage videos={parseTutorialVideos(settings.tutorialVideos?.value)} />;
}
