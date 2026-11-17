import { Suspense } from "react";
import type { Metadata } from "next";
import NewsletterConfirm from "@/src/app/components/pages/NewsletterPage/Confirm";
import PageWrapper from "@/src/app/components/PageWrapper";

export const metadata: Metadata = {
  title: "Confirm your subscription",
  robots: { index: false },
};

export default function NewsletterConfirmPage() {
  return (
    <PageWrapper>
      <Suspense>
        <NewsletterConfirm />
      </Suspense>
    </PageWrapper>
  );
}
