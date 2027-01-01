import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, type CommentStatus } from "@/db/schema";

export async function getApprovedCommentsForArticle(articleId: string) {
  return db.query.comments.findMany({
    where: (comment, { and, eq }) =>
      and(eq(comment.articleId, articleId), eq(comment.status, "approved")),
    with: { author: { columns: { name: true } } },
    orderBy: (comment, { asc }) => asc(comment.createdAt),
  });
}

const PAGE_SIZE = 25;

export async function listCommentsForModeration(status: CommentStatus, page: number) {
  const rows = await db.query.comments.findMany({
    columns: { id: true, body: true, status: true, createdAt: true },
    with: {
      author: { columns: { name: true } },
      article: { columns: { title: true, slug: true } },
    },
    where: eq(comments.status, status),
    orderBy: desc(comments.createdAt),
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  return { comments: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}
