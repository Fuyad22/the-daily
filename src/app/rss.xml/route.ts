import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { escapeXml } from "@/lib/xml";

// Same reason as sitemap.ts: without this, a route with no dynamic segments
// gets executed at build time instead of request time.
export const dynamic = "force-dynamic";

export async function GET() {
  const recent = await db.query.articles.findMany({
    where: and(eq(articles.status, "published"), lte(articles.publishedAt, new Date())),
    orderBy: (article, { desc }) => desc(article.publishedAt),
    limit: 30,
  });

  const items = recent
    .map((article) => {
      const description = article.excerpt || article.dek;
      return `
    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${SITE_URL}/articles/${article.slug}</link>
      <guid>${SITE_URL}/articles/${article.slug}</guid>
      <pubDate>${article.publishedAt ? new Date(article.publishedAt).toUTCString() : ""}</pubDate>${
        description ? `\n      <description>${escapeXml(description)}</description>` : ""
      }
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
    <description>Independent daily reporting and analysis.</description>${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
