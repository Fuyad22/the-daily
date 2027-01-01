import "server-only";
import { and, desc, eq, ilike, inArray } from "drizzle-orm";
import { db } from "@/db";
import { articleAuthors, articles, type ArticleStatus } from "@/db/schema";

const PAGE_SIZE = 25;

/** Articles for the Studio's lists, without their text. */
export async function listArticlesForStudio({
  authorId,
  status,
  search,
  page = 1,
  limit = PAGE_SIZE,
}: {
  /** Leave out to list everyone's. */
  authorId?: string;
  status?: ArticleStatus;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const rows = await db.query.articles.findMany({
    columns: {
      id: true,
      title: true,
      status: true,
      reviewNote: true,
      featured: true,
      isBreaking: true,
      updatedAt: true,
    },
    with: {
      category: { columns: { name: true } },
      authors: { with: { user: { columns: { name: true } } } },
    },
    where: and(
      authorId
        ? inArray(
            articles.id,
            db
              .select({ id: articleAuthors.articleId })
              .from(articleAuthors)
              .where(eq(articleAuthors.userId, authorId))
          )
        : undefined,
      status ? eq(articles.status, status) : undefined,
      search ? ilike(articles.title, `%${search.replace(/[\\%_]/g, "\\$&")}%`) : undefined
    ),
    orderBy: desc(articles.updatedAt),
    limit: limit + 1,
    offset: (page - 1) * limit,
  });

  return { articles: rows.slice(0, limit), hasMore: rows.length > limit };
}
