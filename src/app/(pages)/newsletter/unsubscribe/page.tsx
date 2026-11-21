import { Suspense } from "react";
import type { Metadata } from "next";
import PageWrapper from "@/src/app/components/PageWrapper";
import { UnsubscribeScreen } from "@/src/components/site/unsubscribe-screen";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default function Page() {
  return (
    <PageWrapper>
      <Suspense>
        <UnsubscribeScreen />
      </Suspense>
    </PageWrapper>
  );
}
