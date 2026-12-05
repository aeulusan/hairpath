import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Site-wide social preview (og:image / twitter:image), rendered by satori at
// request time — no binary asset to keep in sync with the brand. Routes can
// override by adding their own opengraph-image file.

export const alt = "HairPath — free AI hair loss assessment and neutral clinic research";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const serif = await readFile(
    join(process.cwd(), "src/assets/InstrumentSerif-Regular.ttf"),
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafaf8",
          padding: "72px 80px",
          position: "relative",
        }}
      >
        {/* soft emerald glow, echoing the site's dark CTA cards */}
        <div
          style={{
            position: "absolute",
            top: -160,
            right: -120,
            width: 480,
            height: 480,
            borderRadius: 480,
            backgroundColor: "rgba(16,185,129,0.14)",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -200,
            left: -140,
            width: 420,
            height: 420,
            borderRadius: 420,
            backgroundColor: "rgba(16,185,129,0.08)",
            filter: "blur(80px)",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 18,
              backgroundColor: "#059669",
            }}
          />
          <div style={{ fontSize: 40, fontWeight: 700, color: "#09090b" }}>HairPath</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontFamily: "Instrument Serif",
              fontSize: 84,
              lineHeight: 1.05,
              color: "#09090b",
              maxWidth: 940,
            }}
          >
            Know where your hair really stands.
          </div>
          <div style={{ fontSize: 30, color: "#52525b", maxWidth: 900 }}>
            Free AI assessment · Neutral clinic research · Every claim sourced
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              display: "flex",
              backgroundColor: "#059669",
              color: "#ffffff",
              fontSize: 24,
              fontWeight: 600,
              padding: "12px 28px",
              borderRadius: 999,
            }}
          >
            hairpath.io
          </div>
          <div style={{ fontSize: 22, color: "#a1a1aa" }}>
            Honest answers — including “not yet”
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Instrument Serif", data: serif, style: "normal", weight: 400 }],
    },
  );
}
