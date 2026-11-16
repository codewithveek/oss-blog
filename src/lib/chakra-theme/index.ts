import {
  extendTheme,
  withDefaultColorScheme,
  type ThemeConfig,
  theme as baseTheme,
  withDefaultProps,
} from "@chakra-ui/react";
import { CardConfig, InputConfig } from "./card";
const config: ThemeConfig = {
  useSystemColorMode: true,
  initialColorMode: "system",
};

const sizes = {
  sizes: {
    ...baseTheme.space,
    max: "max-content",
    min: "min-content",
    full: "100%",
    "3xs": "14rem",
    "2xs": "16rem",
    xs: "20rem",
    sm: "24rem",
    md: "28rem",
    lg: "32rem",
    xl: "36rem",
    "2xl": "42rem",
    "3xl": "48rem",
    "4xl": "56rem",
    "5xl": "64rem",
    "6xl": "72rem",
    "7xl": "80rem",
    "8xl": "90rem",
    container: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1440px",
      "3xl": "1536px",
      "4xl": "1920px",
    },
  },
};
export const chakraTheme = extendTheme(
  config,
  {
    components: {
      Card: CardConfig,
      Input: InputConfig,
    },
    colors: {
      charcoalBlack: "#121212",
      customBlue: "#0070f3",
      // Matches the Clarity theme primary so remaining Chakra screens stay on-brand.
      brand: {
        50: "#eef2ff",
        100: "#dbe3ff",
        200: "#bccafe",
        300: "#8ea2f8",
        400: "#4f6ef2",
        500: "#1d3aa8",
        600: "#17308d",
        700: "#132774",
        800: "#0f1f5c",
        900: "#0b1746",
      },
    },
    sizes,
    styles: {
      global: {
        ":root": {
          "--dash-sidebar-mini-w": "60px",
          "--dash-sidebar-w": "230px",
          "--dash-header-h": "65px",
          "--custom-accent-color": "#0070f3",
          "--link-color": "var(--chakra-colors-brand-500)",
          "--card-raised-soft":
            "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
          "--card-raised": "var(--card-raised-soft)",
        },
      },
    },
    fonts: {
      heading: "var(--font-heading)",
      body: "var(--font-body)",
    },
  },
  withDefaultProps({
    defaultProps: {
      rounded: "xl",
      fontWeight: 500,
    },
    components: ["Input", "NumberInput", "PinInput", "Button"],
  }),

  withDefaultProps({
    defaultProps: {
      rounded: "full",
    },
    components: ["IconButton"],
  }),
  withDefaultColorScheme({ colorScheme: "brand" })
);

// Chakra's default global styles set a border and placeholder colour on every
// element. Those unlayered rules would override Tailwind's utilities, so they
// are dropped; Tailwind's base layer provides the same defaults from tokens.
const globalStyles = chakraTheme.styles.global as Record<string, unknown>;
delete globalStyles["*, *::before, *::after"];
delete globalStyles["*::placeholder"];
