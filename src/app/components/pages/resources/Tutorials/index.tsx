import PageWrapper from "../../../PageWrapper";
import { YouTubeEmbed } from "@/src/components/content/youtube-embed";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";

// TODO(owner): these videos are hard-coded from the original author's
// channel. Replace them or make them configurable before launch.
const tutorials = [
  { title: "Getting Started with Next.js 13", videoId: "ZVnjOPwW4ZA" },
  { title: "Chakra UI Fundamentals", videoId: "iXsM6NkEmFc" },
  { title: "Next.js 13 Blog: From Zero to Production", videoId: "puIQhnjOfbc" },
];

export default function TutorialsPage() {
  return (
    <PageWrapper>
      <Container className="py-12 lg:py-20">
        <PageHeader eyebrow="Resources" title="Video tutorials" />
        <div className="mt-10 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {tutorials.map((tutorial) => (
            <YouTubeEmbed key={tutorial.videoId} videoId={tutorial.videoId} title={tutorial.title} />
          ))}
        </div>
      </Container>
    </PageWrapper>
  );
}
