import { ImageResponse } from "next/og";
import { LOGO_PATH, LOGO_VIEW_BOX } from "@/components/site/logo";

// What Facebook, WhatsApp and others show when someone shares the home page, or
// any page that has no picture of its own.
export const alt = "The Daily Akhbar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        <svg width="960" height="157" viewBox={LOGO_VIEW_BOX}>
          <path d={LOGO_PATH} fill="#121212" />
        </svg>
      </div>
    ),
    size
  );
}
