"use client";
import { useSyncExternalStore } from "react";
import {
  COLOR_SCHEME_STORAGE_KEY,
  type ColorScheme,
  type ColorSchemePreference,
} from "@/src/lib/color-scheme";

export type { ColorScheme };

const listeners = new Set<() => void>();
const systemQuery = "(prefers-color-scheme: dark)";

function readPreference(): ColorSchemePreference {
  try {
    const value = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function resolve(preference: ColorSchemePreference): ColorScheme {
  if (preference !== "system") return preference;
  return window.matchMedia(systemQuery).matches ? "dark" : "light";
}

function apply(scheme: ColorScheme) {
  const root = document.documentElement;
  root.dataset.theme = scheme;
  root.style.colorScheme = scheme;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Follow the system while no choice is saved.
  const media = window.matchMedia(systemQuery);
  const onSystemChange = () => {
    if (readPreference() === "system") apply(resolve("system"));
  };
  // Another tab changed the choice.
  const onStorage = (event: StorageEvent) => {
    if (event.key === COLOR_SCHEME_STORAGE_KEY) apply(resolve(readPreference()));
  };
  media.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = (): ColorScheme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

/**
 * The active color scheme. The head script in the root layout sets it
 * before paint (data-theme on <html>, which Tailwind's dark: reads);
 * this hook reads and changes it.
 */
export function useColorScheme() {
  const colorScheme = useSyncExternalStore(subscribe, getSnapshot, () => "light" as ColorScheme);

  const setColorScheme = (scheme: ColorScheme) => {
    try {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
    } catch {
      // Private mode: still switch for this page view.
    }
    apply(scheme);
  };

  return {
    colorScheme,
    setColorScheme,
    toggleColorScheme: () => setColorScheme(colorScheme === "dark" ? "light" : "dark"),
  };
}
