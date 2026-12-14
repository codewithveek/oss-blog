import type { Metadata } from "next";
import { PenLineIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { requirePermission } from "@/src/lib/auth/require-permission";
import { createDraftPost } from "../actions";

export const metadata: Metadata = { title: "New post" };

/** Start screen for a new post. The draft is only created on submit. */
export default async function Page() {
  await requirePermission("posts:create");
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-brand">
        <PenLineIcon className="size-6" />
      </span>
      <h1 className="mt-5 font-heading text-2xl font-semibold">Start a new post</h1>
      <p className="mt-2 text-muted-foreground">
        We&apos;ll create a private draft. Nothing is published until you choose to.
      </p>
      <form action={createDraftPost} className="mt-6">
        <Button type="submit" size="lg">
          Create draft
        </Button>
      </form>
    </div>
  );
}
