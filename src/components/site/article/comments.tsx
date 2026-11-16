"use client";
import { useId } from "react";
import { SignInForm } from "@/src/components/auth/sign-in-form";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Textarea } from "@/src/components/ui/textarea";
import { useComments } from "@/src/hooks/use-comments";
import { getInitials } from "@/src/lib/content/post";
import type { PostComment } from "@/src/services/comments";
import { decodeAndSanitizeHtml, formatDate } from "@/src/utils";

/** Comment form and thread for a post. Signed-out visitors are asked to sign in. */
export function Comments({ postId }: { postId: string }) {
  const fieldId = useId();
  const {
    comments,
    isLoading,
    draft,
    setDraft,
    submit,
    isPosting,
    canSubmit,
    needsSignIn,
    dismissSignIn,
  } = useComments(postId);

  return (
    <section aria-labelledby="comments-heading" className="mt-16 border-t pt-10">
      <h2
        id="comments-heading"
        className="font-heading text-2xl font-semibold text-foreground"
      >
        Comments{comments.length ? ` (${comments.length})` : ""}
      </h2>

      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor={fieldId} className="sr-only">
          Add a comment
        </label>
        <Textarea
          id={fieldId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Share your thoughts…"
          className="max-h-60 min-h-28 bg-background px-3.5 py-3 shadow-xs md:text-base"
        />
        <Button type="submit" className="mt-3" disabled={!canSubmit}>
          {isPosting ? "Posting…" : "Post comment"}
        </Button>
      </form>

      <div className="mt-10">
        {isLoading ? (
          <CommentsSkeleton />
        ) : comments.length ? (
          <ul className="divide-y">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            No comments yet. Be the first to share your thoughts.
          </p>
        )}
      </div>

      <Dialog
        open={needsSignIn}
        onOpenChange={(open) => !open && dismissSignIn()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign in to comment</DialogTitle>
            <DialogDescription>
              Your comment is saved and will be waiting when you come back.
            </DialogDescription>
          </DialogHeader>
          <SignInForm
            callbackUrl={typeof window === "undefined" ? undefined : window.location.href}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}

function CommentItem({ comment }: { comment: PostComment }) {
  return (
    <li className="flex gap-3 py-5 first:pt-0">
      <Avatar className="size-10">
        {comment.author?.avatar && (
          <AvatarImage src={comment.author.avatar} alt="" />
        )}
        <AvatarFallback>{getInitials(comment.author?.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-semibold text-foreground">
            {comment.author?.name || "Anonymous"}
          </span>
          <span className="text-muted-foreground">
            {" "}
            · {formatDate(new Date(comment.created_at))}
          </span>
        </p>
        <p className="mt-1 whitespace-pre-line text-muted-foreground">
          {decodeAndSanitizeHtml(comment.content)}
        </p>
      </div>
    </li>
  );
}

function CommentsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      {[0, 1].map((item) => (
        <div key={item} className="flex gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
