"use client";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useColorScheme } from "@/src/hooks/use-color-scheme";

export function ThemeToggle() {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const next = colorScheme === "dark" ? "light" : "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Switch to ${next} mode`}
      onClick={toggleColorScheme}
    >
      {/* Both icons render; CSS shows one, so there is no hydration flicker. */}
      <SunIcon className="hidden size-5 dark:block" />
      <MoonIcon className="size-5 dark:hidden" />
    </Button>
  );
}
