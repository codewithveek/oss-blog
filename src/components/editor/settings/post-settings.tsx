"use client";
import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { ImageIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import { MediaPicker } from "@/src/components/dashboard/media/media-picker";
import { PostStatusBadge } from "@/src/components/dashboard/status-badge";
import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Switch } from "@/src/components/ui/switch";
import { Textarea } from "@/src/components/ui/textarea";
import { useEditorStats, type usePostPublishing } from "@/src/hooks/use-post-editor";
import { SUMMARY_MAX_LENGTH, useFeaturedImage, usePostField, usePostSummary } from "@/src/hooks/use-post-settings";
import type { MediaResponse } from "@/src/types";
import { CategoryField } from "./category-field";
import { ScheduleField } from "./schedule-field";
import { SettingsSection } from "./settings-section";
import { TagsField } from "./tags-field";
import { UrlField } from "./url-field";

type Publishing = ReturnType<typeof usePostPublishing>;

const visibilityLabels = { public: "Public", private: "Private" } as const;

/** Everything about the post apart from its title and body. */
export function PostSettings({ editor, publishing }: { editor: Editor | null; publishing: Publishing }) {
  return (
    <div>
      <StatusSection publishing={publishing} />
      <SettingsSection title="URL">
        <UrlField />
      </SettingsSection>
      <CoverSection />
      <SummarySection />
      <SettingsSection title="Category">
        <CategoryField />
      </SettingsSection>
      <SettingsSection title="Tags">
        <TagsField />
      </SettingsSection>
      <DiscussionSection canPublish={publishing.canPublish} />
      <StatsSection editor={editor} />
      {publishing.canDelete && <DangerSection publishing={publishing} />}
    </div>
  );
}

function StatusSection({ publishing }: { publishing: Publishing }) {
  const [visibility, setVisibility] = usePostField("visibility");
  const [scheduledAt] = usePostField("scheduled_at");
  const value = visibility ?? "public";

  return (
    <SettingsSection title="Status" action={<PostStatusBadge status={publishing.status} scheduledAt={scheduledAt} />}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="post-visibility" className="text-sm text-muted-foreground">
          Visibility
        </label>
        <Select value={value} onValueChange={(next) => setVisibility(next as keyof typeof visibilityLabels)}>
          <SelectTrigger id="post-visibility" size="sm" className="w-32">
            <SelectValue>{(current: keyof typeof visibilityLabels) => visibilityLabels[current]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="public">Public</SelectItem>
            <SelectItem value="private">Private</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p className="text-xs text-muted-foreground">
        {value === "private"
          ? "Only people with dashboard access can read it, even once published."
          : publishing.isPublished
            ? "Anyone can read it."
            : "Anyone can read it once it's published."}
      </p>
      {publishing.canPublish && !publishing.isPublished && <ScheduleField publishing={publishing} />}
    </SettingsSection>
  );
}

function CoverSection() {
  const cover = useFeaturedImage();

  return (
    <SettingsSection title="Cover image" description="Shown on post cards and when the post is shared.">
      {cover.image ? (
        <div className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- media from any host */}
          <img src={cover.image.url} alt={cover.image.alt} className="aspect-video w-full rounded-lg border object-cover" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={cover.openPicker}>
              Change
            </Button>
            <Button variant="ghost" size="sm" onClick={cover.remove}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={cover.openPicker}
          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground outline-none transition-colors hover:border-brand hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ImageIcon className="size-5" />
          Choose a cover image
        </button>
      )}
      <MediaPicker
        open={cover.pickerOpen}
        onClose={cover.closePicker}
        onSelect={(media) => cover.choose((Array.isArray(media) ? media[0] : media) as MediaResponse)}
        defaultFilters={{ type: "image" }}
        title="Choose a cover image"
      />
    </SettingsSection>
  );
}

function SummarySection() {
  const { summary, setSummary } = usePostSummary();
  return (
    <SettingsSection title="Summary" description="Appears in post lists and search results.">
      <Textarea
        value={summary}
        onChange={(event) => setSummary(event.target.value)}
        maxLength={SUMMARY_MAX_LENGTH}
        rows={4}
        aria-label="Summary"
        placeholder="A sentence or two about the post"
      />
      <p className="text-right text-xs text-subtle-foreground tabular-nums">
        {summary.length}/{SUMMARY_MAX_LENGTH}
      </p>
    </SettingsSection>
  );
}

function DiscussionSection({ canPublish }: { canPublish: boolean }) {
  const [allowComments, setAllowComments] = usePostField("allow_comments");
  const [isSticky, setIsSticky] = usePostField("is_sticky");
  if (!canPublish) return null;

  return (
    <SettingsSection title="Options">
      <label className="flex items-center justify-between gap-3 text-sm">
        Allow comments
        <Switch checked={!!allowComments} onCheckedChange={(checked) => setAllowComments(checked)} />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>
          Pin to the top
          <span className="block text-xs text-muted-foreground">Featured above newer posts.</span>
        </span>
        <Switch checked={!!isSticky} onCheckedChange={(checked) => setIsSticky(checked)} />
      </label>
    </SettingsSection>
  );
}

function StatsSection({ editor }: { editor: Editor | null }) {
  const stats = useEditorStats(editor);
  const items = [
    { label: "Words", value: stats.words.toLocaleString() },
    { label: "Characters", value: stats.characters.toLocaleString() },
    { label: "Reading time", value: `${stats.readingMinutes} min` },
  ];
  return (
    <SettingsSection title="Stats">
      <dl className="grid grid-cols-3 gap-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg bg-muted/60 px-2.5 py-2">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}

function DangerSection({ publishing }: { publishing: Publishing }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <SettingsSection title="Delete">
      <Button
        variant="outline"
        size="sm"
        className="w-full text-destructive hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2Icon />
        Move to bin
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Move this post to the bin?"
        description="It comes off the site straight away. You can restore it from the Posts page."
        confirmLabel="Move to bin"
        pendingLabel="Moving…"
        isPending={publishing.pending === "delete"}
        onConfirm={() => publishing.moveToBin()}
      />
    </SettingsSection>
  );
}
