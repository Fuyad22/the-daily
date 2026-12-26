import type { MetadataRoute } from "next";
import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { episodePath, showPath } from "@/lib/podcasts/paths";
import { listPublishedEpisodes, listPublishedShows } from "@/lib/podcasts/public";
import { SITE_URL } from "@/lib/site";

// Without this, Next treats sitemap.ts as statically optimizable and queries
// the database at build time instead of request time — unlike every other
// DB-backed route in this app, which is dynamic by default.
export const dynamic = "force-dynamic";

// A single file is plenty for a new site (the sitemap protocol caps a file at
// 50,000 URLs) — switch to generateSitemaps() and split by page once article
// count is anywhere close to that.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [publishedArticles, allCategories, shows, episodes] = await Promise.all([
    db.query.articles.findMany({
      where: and(eq(articles.status, "published"), lte(articles.publishedAt, new Date())),
      columns: { slug: true, updatedAt: true },
    }),
    db.query.categories.findMany({ columns: { slug: true } }),
    listPublishedShows(),
    listPublishedEpisodes({ limit: 5000 }),
  ]);

  return [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    ...allCategories.map((category) => ({
      url: `${SITE_URL}/section/${category.slug}`,
      changeFrequency: "hourly" as const,
      priority: 0.6,
    })),
    ...publishedArticles.map((article) => ({
      url: `${SITE_URL}/articles/${article.slug}`,
      lastModified: article.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...shows.map((show) => ({
      url: `${SITE_URL}${showPath(show)}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...episodes.map(({ episode, show }) => ({
      url: `${SITE_URL}${episodePath(show, episode)}`,
      lastModified: episode.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
