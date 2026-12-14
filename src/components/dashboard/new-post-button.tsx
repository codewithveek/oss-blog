"use client";
import { useFormStatus } from "react-dom";
import { PenSquareIcon } from "lucide-react";
import { createDraftPost } from "@/src/app/(pages)/dashboard/posts/actions";
import { buttonVariants } from "@/src/components/ui/button";
import { Spinner } from "@/src/components/ui/spinner";
import { cn } from "@/src/lib/utils";

/** Creates a draft and opens it in the editor. */
export function NewPostButton({
  label = "New post",
  iconOnly = false,
  className,
  onSubmit,
  ...props
}: Omit<React.ComponentProps<"form">, "action" | "children"> & {
  label?: string;
  iconOnly?: boolean;
}) {
  return (
    <form action={createDraftPost} onSubmit={onSubmit} {...props}>
      <SubmitButton label={label} iconOnly={iconOnly} className={className} />
    </form>
  );
}

function SubmitButton({ label, iconOnly, className }: { label: string; iconOnly: boolean; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={iconOnly ? label : undefined}
      className={cn(buttonVariants(), className)}
    >
      {pending ? <Spinner /> : <PenSquareIcon />}
      {!iconOnly && (pending ? "Creating…" : label)}
    </button>
  );
}
