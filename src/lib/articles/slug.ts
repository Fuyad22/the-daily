import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function uniqueArticleSlug(title: string, excludeId?: string): Promise<string> {
  return uniqueSlug(slugify(title), async (slug) => {
    const existing = await db.query.articles.findFirst({
      where: excludeId
        ? and(eq(articles.slug, slug), ne(articles.id, excludeId))
        : eq(articles.slug, slug),
      columns: { id: true },
    });
    return Boolean(existing);
  });
}
