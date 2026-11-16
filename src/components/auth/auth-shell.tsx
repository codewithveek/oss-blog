import { SiteLogo } from "@/src/components/site/site-logo";
import { cn } from "@/src/lib/utils";

/**
 * Focused layout for sign-in, sign-up and verification: the logo links home,
 * then a single narrow column with a heading, an intro and the form.
 */
export function AuthShell({
  title,
  description,
  icon,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  /** Optional illustration above the heading, e.g. an envelope for "check your email". */
  icon?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="px-4 pt-6 sm:px-8 sm:pt-8">
        <SiteLogo />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-12 pb-16 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <AuthHeading title={title} description={description} icon={icon} />
          {children && <div className="mt-8">{children}</div>}
          {footer && (
            <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>
          )}
        </div>
      </main>
    </div>
  );
}

/** The title block on its own, for auth content shown inside a dialog. */
export function AuthHeading({
  title,
  description,
  icon,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("text-center", className)}>
      {icon && (
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-xl border bg-background shadow-xs [&_svg]:size-7 [&_svg]:text-foreground">
          {icon}
        </div>
      )}
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
      {description && (
        <p className="mt-3 text-base text-pretty text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

/** "or" rule between Google and the email form. */
export function AuthDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-sm text-subtle-foreground" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Inline error under a form, announced to screen readers. */
export function AuthError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
    >
      {children}
    </p>
  );
}
