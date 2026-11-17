import PageWrapper from "../../../PageWrapper";
import { YouTubeEmbed } from "@/src/components/content/youtube-embed";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";
import type { TutorialVideo } from "@/src/lib/content/tutorials";

/** Video tutorials, managed in Dashboard → Settings → Tutorials. */
export default function TutorialsPage({ videos }: { videos: TutorialVideo[] }) {
  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <PageHeader eyebrow="Resources" title="Video tutorials" />
        {videos.length ? (
          <div className="mt-10 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <YouTubeEmbed key={video.videoId} videoId={video.videoId} title={video.title} />
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-lg border border-dashed py-16 text-center text-muted-foreground">
            No tutorials yet. Check back soon.
          </p>
        )}
      </Container>
    </PageWrapper>
  );
}
