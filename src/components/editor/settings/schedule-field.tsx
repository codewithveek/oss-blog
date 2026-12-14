"use client";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarClockIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import type { usePostPublishing } from "@/src/hooks/use-post-editor";

type Publishing = ReturnType<typeof usePostPublishing>;

/** "2026-12-14T09:30", the value a datetime-local input uses, in local time. */
const toInputValue = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm");

/** Choose when a draft publishes itself, or cancel a schedule. */
export function ScheduleField({ publishing }: { publishing: Publishing }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const { scheduledAt, pending } = publishing;
  const busy = pending === "schedule" || pending === "unschedule";

  const startEditing = () => {
    const nextHour = new Date(Date.now() + 60 * 60 * 1000);
    nextHour.setMinutes(0, 0, 0);
    setValue(toInputValue(scheduledAt ?? nextHour));
    setEditing(true);
  };

  if (editing) {
    return (
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await publishing.schedule(new Date(value))) setEditing(false);
        }}
        className="space-y-2"
      >
        <label htmlFor="post-schedule" className="text-xs font-medium text-muted-foreground">
          Publish on
        </label>
        <Input
          id="post-schedule"
          type="datetime-local"
          value={value}
          min={toInputValue(new Date())}
          onChange={(event) => setValue(event.target.value)}
          required
        />
        <p className="text-xs text-subtle-foreground">
          Your time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ")}
        </p>
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={busy || !value}>
            {busy ? "Saving…" : "Schedule"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  if (scheduledAt) {
    return (
      <div className="flex items-start gap-3 rounded-lg bg-muted/60 p-3">
        <CalendarClockIcon className="mt-0.5 size-4 shrink-0 text-brand" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium">Publishes {format(scheduledAt, "EEE d MMM yyyy, HH:mm")}</p>
          <div className="mt-1 flex gap-3 text-xs">
            <button type="button" onClick={startEditing} className="font-medium text-brand hover:underline">
              Change
            </button>
            <button
              type="button"
              onClick={() => publishing.unschedule()}
              disabled={busy}
              className="font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              Cancel schedule
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Button variant="outline" size="sm" className="w-full" onClick={startEditing}>
      <CalendarClockIcon />
      Schedule for later
    </Button>
  );
}
