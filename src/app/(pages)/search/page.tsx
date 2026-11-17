import { Suspense } from "react";
import type { Metadata } from "next";
import PageWrapper from "../../components/PageWrapper";
import SearchResults from "../../components/pages/PostSearchPage";

export const metadata: Metadata = {
  title: "Search",
  // Result pages are endless permutations; keep them out of search engines.
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <PageWrapper>
      <Suspense>
        <SearchResults />
      </Suspense>
    </PageWrapper>
  );
}
