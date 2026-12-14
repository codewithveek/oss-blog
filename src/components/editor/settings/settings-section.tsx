import { cn } from "@/src/lib/utils";

/** One group in the post settings panel. */
export function SettingsSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const id = `settings-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn("space-y-3 border-b px-5 py-5 last:border-b-0", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={id} className="text-sm font-semibold text-foreground">
            {title}
          </h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
