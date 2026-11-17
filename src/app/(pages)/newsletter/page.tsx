import type { Metadata } from "next";
import PageWrapper from "../../components/PageWrapper";
import { NewsletterPage } from "../../components/pages/NewsletterPage";
import { getPosts } from "@/src/lib/queries/posts";
import { getSettings } from "@/src/lib/queries/settings";
import type { PostSelect } from "@/src/types";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const siteName = settings?.siteName?.value || "our blog";
  const title = `Subscribe to ${siteName}`;
  const description = settings?.siteDescription?.value || "New articles delivered by email.";
  return {
    title: "Newsletter",
    description,
    openGraph: {
      title,
      description,
      url: "/newsletter",
      siteName: settings?.siteName?.value,
      images: [{ url: `/api/og?title=${encodeURIComponent(title)}`, width: 1200, height: 630 }],
      type: "website",
    },
  };
}

export default async function Newsletter() {
  const [settings, recent] = await Promise.all([
    getSettings(),
    getPosts({ limit: 3 }).catch(() => ({ data: [] })),
  ]);

  return (
    <PageWrapper>
      <NewsletterPage
        siteName={settings?.siteName?.value || "our blog"}
        description={settings?.siteDescription?.value}
        recentPosts={recent.data as PostSelect[]}
      />
    </PageWrapper>
  );
}
