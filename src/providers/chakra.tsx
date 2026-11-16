"use client";

import { ChakraProvider as BaseChakraProvider } from "@chakra-ui/react";
import { chakraTheme } from "../lib/chakra-theme";
import { Toaster } from "../components/ui/sonner";
import { TooltipProvider } from "../components/ui/tooltip";

export function ChakraProvider({ children }: { children: React.ReactNode }) {
  return (
    <BaseChakraProvider theme={chakraTheme} resetCSS={false}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </BaseChakraProvider>
  );
}
