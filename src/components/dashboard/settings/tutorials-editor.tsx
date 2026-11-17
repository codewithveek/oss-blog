"use client";
import { useMemo, useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import type { SettingsForm } from "@/src/hooks/use-settings-form";
import {
  extractYouTubeId,
  parseTutorialVideos,
  serializeTutorialVideos,
  type TutorialVideo,
} from "@/src/lib/content/tutorials";

const KEY = "tutorialVideos";

/** Ordered list of YouTube videos for the tutorials page. */
export function TutorialsEditor({ form }: { form: SettingsForm }) {
  const videos = useMemo(() => parseTutorialVideos(form.value(KEY)), [form]);
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const newId = extractYouTubeId(link);

  const update = (next: TutorialVideo[]) => form.setValue(KEY, serializeTutorialVideos(next));
  const move = (index: number, offset: number) => {
    const next = [...videos];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    update(next);
  };

  return (
    <div className="space-y-6">
      {videos.length ? (
        <ol className="divide-y rounded-lg border">
          {videos.map((video, index) => (
            <li key={`${video.videoId}-${index}`} className="flex items-center gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail */}
              <img
                src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
                alt=""
                className="h-12 w-20 shrink-0 rounded-md object-cover"
              />
              <Input
                aria-label={`Title of video ${index + 1}`}
                value={video.title}
                placeholder="Title"
                onChange={(event) =>
                  update(videos.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)))
                }
              />
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon-sm" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Move down"
                  disabled={index === videos.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${video.title || "video"}`}
                  onClick={() => update(videos.filter((_, i) => i !== index))}
                >
                  <Trash2Icon />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No videos yet. While the list is empty, the Tutorials link is hidden from the site.
        </p>
      )}

      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!newId) return;
          update([...videos, { videoId: newId, title: title.trim() }]);
          setLink("");
          setTitle("");
        }}
      >
        <Input
          aria-label="YouTube link or video ID"
          placeholder="YouTube link or video ID"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          aria-invalid={link.length > 0 && !newId}
        />
        <Input
          aria-label="Title (optional)"
          placeholder="Title (optional)"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={!newId}>
          <PlusIcon />
          Add video
        </Button>
        {link.length > 0 && !newId && (
          <p className="text-sm text-destructive sm:col-span-3">That isn&apos;t a YouTube link or video ID.</p>
        )}
      </form>
    </div>
  );
}
