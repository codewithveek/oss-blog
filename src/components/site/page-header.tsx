import { cn } from "@/src/lib/utils";

/** Title block for listing pages: optional eyebrow, heading and intro. */
export function PageHeader({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  className?: string;
}) {
  return (
    <header className={cn("max-w-3xl", className)}>
      {eyebrow && (
        <p className="text-sm font-semibold text-brand lg:text-base">{eyebrow}</p>
      )}
      <h1 className="mt-3 font-heading text-3xl leading-tight font-semibold text-balance text-foreground sm:text-4xl lg:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="mt-4 text-lg text-pretty text-muted-foreground lg:text-xl">
          {description}
        </p>
      )}
    </header>
  );
}
