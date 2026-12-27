import { ImageResponse } from "next/og";
import { LOGO_PATH, LOGO_VIEW_BOX } from "@/components/site/logo";
import { getPublishedArticleBySlug } from "@/lib/articles/public";
import { SITE_NAME } from "@/lib/site";

export const alt = "The Daily Akhbar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#faf8f4",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 28,
              color: "#a3241b",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: 4,
            }}
          >
            {article?.category?.name ?? SITE_NAME}
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#17140f",
              marginTop: 28,
              lineHeight: 1.15,
            }}
          >
            {article?.title ?? SITE_NAME}
          </div>
        </div>
        <svg width="380" height="62" viewBox={LOGO_VIEW_BOX}>
          <path d={LOGO_PATH} fill="#17140f" />
        </svg>
      </div>
    ),
    size
  );
}
