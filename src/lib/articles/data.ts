import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { isUuid } from "@/lib/uuid";

export async function getArticleForEdit(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.articles.findFirst({
    where: eq(articles.id, id),
    with: {
      tags: true,
      authors: { with: { user: { columns: { name: true } } } },
    },
  });
}

export const listCategories = cache(async () => {
  return db.query.categories.findMany({
    orderBy: (category, { asc }) => asc(category.name),
  });
});

export async function listTags() {
  return db.query.tags.findMany({
    orderBy: (tag, { asc }) => asc(tag.name),
  });
}
