"use client";
import { useColorMode } from "@chakra-ui/react";

export type ColorScheme = "light" | "dark";

/**
 * Single access point for the active color scheme.
 *
 * It delegates to Chakra's color mode while Chakra is still mounted, because
 * Chakra owns the `data-theme` attribute the Tailwind `dark:` variant reads.
 * When Chakra is removed, only this file changes.
 */
export function useColorScheme() {
  const { colorMode, setColorMode, toggleColorMode } = useColorMode();
  return {
    colorScheme: colorMode as ColorScheme,
    setColorScheme: (scheme: ColorScheme) => setColorMode(scheme),
    toggleColorScheme: toggleColorMode,
  };
}
