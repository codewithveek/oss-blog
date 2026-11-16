import { cn } from "@/src/lib/utils";

/** Centers page content at the theme's page width with responsive gutters. */
export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8", className)}
      {...props}
    />
  );
}
