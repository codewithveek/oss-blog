"use client";
import { useEffect, useState } from "react";

const BACK_ONLINE_NOTICE_MS = 3000;

/**
 * Connection state for a status banner: "offline" while disconnected, then
 * "back-online" briefly after reconnecting, otherwise null.
 */
export function useOnlineStatus() {
  const [notice, setNotice] = useState<"offline" | "back-online" | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onOffline = () => {
      clearTimeout(timer);
      setNotice("offline");
    };
    const onOnline = () => {
      setNotice("back-online");
      timer = setTimeout(() => setNotice(null), BACK_ONLINE_NOTICE_MS);
    };
    if (!navigator.onLine) onOffline();
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return notice;
}
