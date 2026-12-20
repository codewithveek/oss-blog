/**
 * Colours and composition for generated post covers (see /api/og). Light
 * tints from the Clarity palette, so covers sit quietly next to real
 * photography.
 */
export const COVER_PALETTES = [
  { name: "blue", background: "#eef4ff", ring: "#c7d7fe", accent: "#1d3aa8", ink: "#101828", muted: "#475467" },
  { name: "violet", background: "#f4f3ff", ring: "#d9d6fe", accent: "#5925dc", ink: "#101828", muted: "#475467" },
  { name: "teal", background: "#effcf8", ring: "#99f6e0", accent: "#107569", ink: "#101828", muted: "#475467" },
  { name: "amber", background: "#fffaeb", ring: "#fedf89", accent: "#b54708", ink: "#101828", muted: "#475467" },
  { name: "rose", background: "#fff1f3", ring: "#fecdd6", accent: "#c01048", ink: "#101828", muted: "#475467" },
  { name: "sky", background: "#f0f9ff", ring: "#b9e6fe", accent: "#026aa2", ink: "#101828", muted: "#475467" },
] as const;

export type CoverPalette = (typeof COVER_PALETTES)[number];

/** A stable 32-bit hash, so the same text always gets the same cover. */
export function hashText(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function coverPalette(key: string): CoverPalette {
  return COVER_PALETTES[hashText(key.trim().toLowerCase()) % COVER_PALETTES.length];
}

export type CoverRing = { x: number; y: number; w: number; h: number; rotate: number; stroke: number };

/**
 * Three overlapping ellipses on the right-hand side. Position (as a
 * fraction of the image), size (px at 1200 wide) and tilt vary with the key
 * within ranges that keep the left side clear for text.
 */
export function coverLayout(key: string): CoverRing[] {
  let seed = hashText(key) || 1;
  const next = () => {
    // xorshift32: small, deterministic, good enough for layout.
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const between = (min: number, max: number) => min + next() * (max - min);

  const x = between(0.77, 0.84);
  const y = between(0.42, 0.58);
  const tilt = between(-24, 24);
  return [
    { x, y, w: between(380, 460), h: between(220, 280), rotate: tilt, stroke: 4 },
    { x: x + between(-0.04, 0.04), y: y + between(-0.06, 0.06), w: between(560, 660), h: between(340, 420), rotate: tilt + between(8, 18), stroke: 3 },
    { x: x + between(-0.05, 0.05), y: y + between(-0.08, 0.08), w: between(760, 880), h: between(480, 560), rotate: tilt - between(6, 14), stroke: 2 },
  ];
}

/** Long titles are cut at a word with an ellipsis, so they fit in three lines. */
export function shortenTitle(text: string, max = 110) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:!?-]+$/, "")}…`;
}
