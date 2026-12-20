import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getSettings } from "@/src/lib/queries/settings";
import { coverLayout, coverPalette, shortenTitle } from "@/src/lib/content/cover";

export const runtime = "nodejs";

// Gabarito, the site's heading font, bundled so covers render offline and
// look like the rest of the site. Loaded once per server.
const fontDir = path.join(process.cwd(), "src/app/api/og/fonts");
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all(
    ([500, 700] as const).map(async (weight) => ({
      name: "Gabarito",
      data: await readFile(path.join(fontDir, `Gabarito-${weight}.ttf`)),
      weight,
      style: "normal" as const,
    }))
  ).catch((error) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

function formatDate(value: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Remote images only: Satori fetches them itself and can't read site-relative paths. */
const absoluteImage = (value: string | null) => (value && /^https:\/\//.test(value) ? value : null);

/**
 * Generated artwork for posts without an image.
 *
 * - variant=cover (used on the site): artwork only. The title, category
 *   and site name are already printed around it on the page and in cards.
 * - variant=social (the default): a share card with the site name, title,
 *   author and date, for link previews where the image stands alone.
 *
 * The colours come from the category, and the ring arrangement from the
 * title, so posts in one topic share a colour without all looking alike.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "";
  const description = searchParams.get("description") || "";
  const category = searchParams.get("category") || "";
  const name = searchParams.get("name") || "";
  const avatar = absoluteImage(searchParams.get("avatar"));
  const date = formatDate(searchParams.get("date"));
  const readingTime = Number(searchParams.get("readingTime")) || 0;
  const variant = searchParams.get("variant") === "cover" ? "cover" : "social";

  const clampSize = (value: string | null, fallback: number) => Math.min(Math.max(Number(value) || fallback, 200), 2000);
  const width = clampSize(searchParams.get("w"), 1200);
  const height = clampSize(searchParams.get("h"), 630);
  // Everything is drawn for 1200px wide and scaled, so small card covers
  // keep the same proportions.
  const s = width / 1200;

  const settings = await getSettings().catch(() => null);
  const siteName = settings?.siteName?.value || "Penstack";
  const palette = coverPalette(category || title || siteName);
  // Share cards keep the rings right of the text; covers have no text, so
  // the arrangement moves to the middle.
  const rings = coverLayout(title || category || siteName).map((ring) =>
    variant === "cover" ? { ...ring, x: ring.x - 0.3 } : ring
  );

  const meta = [date, readingTime ? `${readingTime} min read` : ""].filter(Boolean).join(" · ");

  try {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            position: "relative",
            overflow: "hidden",
            backgroundColor: palette.background,
            fontFamily: "Gabarito",
            color: palette.ink,
          }}
        >
          {/* Outlined rings, like the hand-drawn circles in the theme's photography. */}
          {rings.map((ring, index) => (
            <div
              key={index}
              style={{
                position: "absolute",
                display: "flex",
                left: ring.x * width - (ring.w * s) / 2,
                top: ring.y * height - (ring.h * s) / 2,
                width: ring.w * s,
                height: ring.h * s,
                borderRadius: "50%",
                border: `${ring.stroke * s}px solid ${index === 0 ? palette.accent : palette.ring}`,
                opacity: index === 0 ? 0.9 : 1,
                transform: `rotate(${ring.rotate}deg)`,
              }}
            />
          ))}
          {/* A solid dot where the rings meet. */}
          <div
            style={{
              position: "absolute",
              display: "flex",
              left: rings[0].x * width - 14 * s,
              top: rings[0].y * height - 14 * s,
              width: 28 * s,
              height: 28 * s,
              borderRadius: "9999px",
              backgroundColor: palette.accent,
            }}
          />

          {variant === "social" && (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: `${72 * s}px ${80 * s}px`,
              }}
            >
              {/* Site name, as in the header: a dot and the name. */}
              <div style={{ display: "flex", alignItems: "center", gap: 14 * s, fontSize: 30 * s, fontWeight: 700 }}>
                <div style={{ display: "flex", width: 14 * s, height: 14 * s, borderRadius: "9999px", backgroundColor: palette.ink }} />
                {siteName}
              </div>

              <div style={{ display: "flex", flexDirection: "column", maxWidth: "60%" }}>
                {category && (
                  <div style={{ display: "flex", fontSize: 28 * s, fontWeight: 500, color: palette.accent, marginBottom: 18 * s }}>
                    {category}
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    fontSize: (title.length > 70 ? 54 : 66) * s,
                    fontWeight: 700,
                    lineHeight: 1.12,
                    letterSpacing: "-0.015em",
                  }}
                >
                  {shortenTitle(title || siteName)}
                </div>
                {description && !name && (
                  <div style={{ display: "flex", marginTop: 20 * s, fontSize: 28 * s, fontWeight: 500, color: palette.muted, lineHeight: 1.4 }}>
                    {shortenTitle(description, 140)}
                  </div>
                )}
              </div>

              {name || meta ? (
                <div style={{ display: "flex", alignItems: "center", gap: 18 * s }}>
                  {avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatar} width={56 * s} height={56 * s} style={{ borderRadius: "9999px", objectFit: "cover" }} alt="" />
                  ) : name ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 56 * s,
                        height: 56 * s,
                        borderRadius: "9999px",
                        backgroundColor: palette.ring,
                        color: palette.accent,
                        fontSize: 24 * s,
                        fontWeight: 700,
                      }}
                    >
                      {name.trim().charAt(0).toUpperCase()}
                    </div>
                  ) : null}
                  <div style={{ display: "flex", flexDirection: "column", fontSize: 26 * s }}>
                    {name && <div style={{ display: "flex", fontWeight: 700 }}>{name}</div>}
                    {meta && <div style={{ display: "flex", fontWeight: 500, color: palette.muted }}>{meta}</div>}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex" }} />
              )}
            </div>
          )}
        </div>
      ),
      {
        width,
        height,
        fonts: await loadFonts(),
        headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
      }
    );
  } catch (error) {
    console.error("Cover generation failed:", error);
    return new Response("Cover generation failed", { status: 500 });
  }
}
