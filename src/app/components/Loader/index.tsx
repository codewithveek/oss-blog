import { Spinner } from "@/src/components/ui/spinner";

interface LoaderProps {
  loadingText?: string;
}

/** Centered spinner with optional text, for loading sections. */
export default function Loader({ loadingText }: LoaderProps) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-8 text-muted-foreground">
      <Spinner className="size-6" />
      <span className={loadingText ? "text-sm" : "sr-only"}>{loadingText || "Loading"}…</span>
    </div>
  );
}
