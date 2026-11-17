"use client";
import { useEffect, useState } from "react";

const STORAGE_KEY = "penstack:sidebar-collapsed";

/** Whether the dashboard sidebar shows icons only. Remembered per browser. */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      // Read after mount so server and first client render agree.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // Storage unavailable (private mode); keep the default.
    }
  }, []);

  function toggle() {
    setCollapsed((value) => {
      try {
        localStorage.setItem(STORAGE_KEY, value ? "0" : "1");
      } catch {
        // Not persisted; the toggle still works for this visit.
      }
      return !value;
    });
  }

  return { collapsed, toggle };
}
