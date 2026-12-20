import { withBasePath } from "@/src/lib/base-path";
import { useCallback, useEffect, useRef } from "react";

export const useTrackView = (postId: number) => {
  const timeSpentRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const isTrackingRef = useRef<boolean>(false);

  const trackView = useCallback(async () => {
    if (isTrackingRef.current) return;

    try {
      isTrackingRef.current = true;
      const now = Date.now();
      timeSpentRef.current = Math.round((now - startTimeRef.current) / 1000);

      const response = await fetch(withBasePath("/api/track-view"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          post_id: postId,
          time_spent: timeSpentRef.current,
          timestamp: now,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to track view");
      }
    } catch (error) {
      console.error("Error tracking view:", error);
    } finally {
      isTrackingRef.current = false;
    }
  }, [postId]);

  useEffect(() => {
    startTimeRef.current = Date.now();
    const initialTrackTimeout = setTimeout(() => trackView(), 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        trackView();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimeout(initialTrackTimeout);

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      trackView();
    };
  }, [trackView]);
};
