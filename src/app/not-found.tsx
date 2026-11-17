import Link from "next/link";
import PageWrapper from "./components/PageWrapper";
import { Container } from "@/src/components/site/container";
import { buttonVariants } from "@/src/components/ui/button";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <PageWrapper>
      <Container className="flex justify-center py-24 lg:py-32">
        <div className="max-w-xl text-center">
          <p className="text-sm font-semibold text-brand lg:text-base">404 error</p>
          <h1 className="mt-3 font-heading text-4xl font-semibold text-foreground sm:text-5xl">
            We can&apos;t find that page
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            It may have been moved or deleted, or the link has a typo.
          </p>
          <div className="mt-10 flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Link href="/search" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Search articles
            </Link>
            <Link href="/" className={buttonVariants({ size: "lg" })}>
              Go to the homepage
            </Link>
          </div>
        </div>
      </Container>
    </PageWrapper>
  );
}
