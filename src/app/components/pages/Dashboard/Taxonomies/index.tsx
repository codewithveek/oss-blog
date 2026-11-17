"use client";
import { useId } from "react";
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCan } from "@/src/hooks/use-can";
import { useTaxonomyAdmin } from "@/src/hooks/use-taxonomy-admin";
import { TAXONOMY_KINDS } from "@/src/lib/taxonomies/kinds";

export default function DashboardTaxonomyPage() {
  const admin = useTaxonomyAdmin();
  const { can } = useCan();
  const canManage = can(admin.kind === "categories" ? "categories:create" : "tags:create");
  const { singular, plural } = admin.labels;
  const formId = useId();

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Taxonomies"
        description="Categories group articles by topic; tags describe what they cover."
        actions={
          canManage && (
            <Button onClick={admin.startCreate}>
              <PlusIcon />
              Add {singular}
            </Button>
          )
        }
      />

      <Tabs value={admin.kind} onValueChange={(value) => admin.setKind(value as typeof admin.kind)}>
        <TabsList variant="line" className="w-full justify-start gap-2 border-b">
          {TAXONOMY_KINDS.map((kind) => (
            <TabsTrigger key={kind} value={kind} className="flex-none px-3 capitalize">
              {kind}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="rounded-xl border bg-background shadow-xs">
        <div className="flex items-center gap-3 border-b p-4">
          <div className="relative w-full sm:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              type="search"
              aria-label={`Filter ${plural}`}
              placeholder={`Filter ${plural}`}
              value={admin.filter}
              onChange={(event) => admin.setFilter(event.target.value)}
              className="pl-10"
            />
          </div>
          <p className="ml-auto hidden text-sm text-muted-foreground sm:block">
            {admin.total} {admin.total === 1 ? singular : plural}
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs font-semibold text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="hidden px-4 py-3 sm:table-cell">Slug</th>
              <th scope="col" className="px-4 py-3 text-right">Posts</th>
              {canManage && <th scope="col" className="w-24 px-4 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {admin.isLoading
              ? [0, 1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={4} className="px-4 py-4"><Skeleton className="h-5 w-full" /></td>
                  </tr>
                ))
              : admin.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-semibold text-foreground">{item.name}</td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">{item.slug}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">{item.postCount}</td>
                    {canManage && (
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.name}`} onClick={() => admin.startEdit(item)}>
                          <PencilIcon />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.name}`} onClick={() => admin.askToDelete(item)}>
                          <Trash2Icon />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
          </tbody>
        </table>
        {!admin.isLoading && !admin.items.length && (
          <p className="px-4 py-16 text-center text-muted-foreground">
            {admin.isError
              ? `${plural} couldn't be loaded.`
              : admin.filter
                ? `No ${plural} match “${admin.filter}”.`
                : `No ${plural} yet.`}
          </p>
        )}
      </div>

      <Dialog open={admin.draft !== null} onOpenChange={(open) => !open && admin.closeDraft()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{admin.draft?.id ? `Edit ${singular}` : `New ${singular}`}</DialogTitle>
            <DialogDescription>The slug is the part of the address, e.g. /category/remote-work.</DialogDescription>
          </DialogHeader>
          <form
            id={formId}
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              admin.submitDraft();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>Name</Label>
              <Input
                id={`${formId}-name`}
                required
                autoFocus
                value={admin.draft?.name ?? ""}
                onChange={(event) => admin.setDraftName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-slug`}>Slug</Label>
              <Input
                id={`${formId}-slug`}
                required
                className="font-mono text-sm"
                value={admin.draft?.slug ?? ""}
                onChange={(event) => admin.setDraftSlug(event.target.value)}
              />
            </div>
            {admin.saveError && <p role="alert" className="text-sm text-destructive">{admin.saveError}</p>}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={admin.closeDraft} disabled={admin.isSaving}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={admin.isSaving}>
              {admin.isSaving ? "Saving…" : admin.draft?.id ? "Save" : `Add ${singular}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={admin.pendingDelete !== null}
        onOpenChange={(open) => !open && admin.cancelDelete()}
        title={`Delete “${admin.pendingDelete?.name}”?`}
        description={
          admin.pendingDelete?.postCount
            ? `${admin.pendingDelete.postCount} ${admin.pendingDelete.postCount === 1 ? "post uses" : "posts use"} it. ${
                admin.kind === "categories" ? "They will have no category." : "The tag is removed from them."
              } This can't be undone.`
            : "No posts use it. This can't be undone."
        }
        isPending={admin.isDeleting}
        onConfirm={admin.confirmDelete}
      />
    </div>
  );
}
