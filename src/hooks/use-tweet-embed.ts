"use client";
import { useEffect, useRef, useState } from "react";
import { useColorScheme } from "./use-color-scheme";

type TwitterWidgets = {
  widgets: {
    createTweet: (
      id: string,
      target: HTMLElement,
      options?: Record<string, unknown>
    ) => Promise<HTMLElement | undefined>;
  };
};

/** The global X's script installs; typed locally to avoid clashing declarations. */
const widgetsGlobal = () => (window as unknown as { twttr?: TwitterWidgets }).twttr;

const EMBED_TIMEOUT_MS = 8000;
const SCRIPT_SRC = "https://platform.twitter.com/widgets.js";
let scriptPromise: Promise<TwitterWidgets | undefined> | null = null;

/** Loads X's widget script once per page. */
function loadWidgets() {
  const existing = widgetsGlobal();
  if (existing?.widgets) return Promise.resolve(existing);
  scriptPromise ??= new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(widgetsGlobal());
    script.onerror = () => {
      scriptPromise = null;
      resolve(undefined);
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type TweetEmbedStatus = "loading" | "ready" | "failed";

/**
 * Renders an X post into the returned ref, matching the site's colour
 * scheme. Status turns "failed" when the post or the script can't load
 * (deleted post, blocked script), so a plain link can be shown instead.
 */
export function useTweetEmbed(tweetId: string) {
  const ref = useRef<HTMLDivElement>(null);
  const { colorScheme } = useColorScheme();
  const [status, setStatus] = useState<TweetEmbedStatus>("loading");

  useEffect(() => {
    const target = ref.current;
    if (!target || !tweetId) return;
    let cancelled = false;
    setStatus("loading");
    target.replaceChildren();

    loadWidgets().then(async (twttr) => {
      if (cancelled) return;
      if (!twttr) return setStatus("failed");
      // X sometimes never settles (blocked tracking, deleted post); give up
      // after a while and show the plain link.
      const timeout = new Promise<undefined>((resolve) =>
        setTimeout(() => resolve(undefined), EMBED_TIMEOUT_MS)
      );
      const element = await Promise.race([
        twttr.widgets
          .createTweet(tweetId, target, { theme: colorScheme, dnt: true, align: "center" })
          .catch(() => undefined),
        timeout,
      ]);
      if (!cancelled) setStatus(element ? "ready" : "failed");
    });

    return () => {
      cancelled = true;
      target.replaceChildren();
    };
  }, [tweetId, colorScheme]);

  return { ref, status };
}
