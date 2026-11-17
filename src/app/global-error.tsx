"use client";
import "./globals.css";

/**
 * Last-resort error screen. It replaces the root layout, so it can't rely on
 * providers or site settings; plain markup and theme tokens only.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <main className="flex min-h-dvh items-center justify-center px-4">
          <div className="max-w-xl text-center">
            <p className="text-sm font-semibold text-brand">Something went wrong</p>
            <h1 className="mt-3 font-heading text-4xl font-semibold sm:text-5xl">
              This page didn&apos;t load
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              An unexpected error stopped the page from loading. Trying again usually fixes it.
            </p>
            {error.digest && (
              <p className="mt-3 text-sm text-subtle-foreground">Reference: {error.digest}</p>
            )}
            <div className="mt-10 flex flex-col-reverse justify-center gap-3 sm:flex-row">
              {/* A full reload: the client router may be what failed. */}
              <a
                href="./"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-input px-5 font-semibold shadow-xs hover:bg-muted"
              >
                Go to the homepage
              </a>
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground shadow-xs hover:bg-primary-hover"
              >
                Try again
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
