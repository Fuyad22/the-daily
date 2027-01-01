"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { articleAuthors, articles, articleTags } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { canDelete } from "@/lib/publishing/rules";
import {
  announceSave,
  logSave,
  nextReviewNote,
  refusal,
  saveOptionsSchema,
  type SaveOptions,
} from "@/lib/publishing/save";
import { isUuid } from "@/lib/uuid";
import { isBlank, renderArticleContent } from "./render";
import { uniqueArticleSlug } from "./slug";

const articleInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  dek: z.string().trim().max(300).optional(),
  contentJson: z.record(z.string(), z.unknown()),
  excerpt: z.string().trim().max(500).optional(),
  heroImageUrl: z.string().trim().max(2000).optional(),
  heroImageAlt: z.string().trim().max(200).optional(),
  categoryId: z.uuid("Choose a category."),
  tagIds: z.array(z.uuid()).max(10),
  isPremium: z.boolean(),
  featured: z.enum(["lead", "headline"]).nullable().optional(),
  isBreaking: z.boolean().optional(),
  seoTitle: z.string().trim().max(200).optional(),
  seoDescription: z.string().trim().max(300).optional(),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;
export type ActionResult<T = { ok: true }> = { error: string } | T;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const GONE = { error: "This article no longer exists." };

const studioPath = (id: string) => `/studio/articles/${id}/edit`;

async function findArticle(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.articles.findFirst({
    where: eq(articles.id, id),
    columns: { id: true, slug: true, publishedAt: true },
  });
}

/** Keeps the article as it is until the change is made, so that two people can't decide at once. */
async function lockArticle(tx: Tx, id: string, userId: string) {
  if (!isUuid(id)) return undefined;
  const [article] = await tx.select().from(articles).where(eq(articles.id, id)).for("update");
  if (!article) return undefined;

  const authors = await tx
    .select({ id: articleAuthors.userId })
    .from(articleAuthors)
    .where(eq(articleAuthors.articleId, id));
  const writerIds = authors.map((author) => author.id);
  return { ...article, writerIds, isMine: writerIds.includes(userId) };
}

// Only one published article should be the homepage lead at a time.
async function clearOtherLeads(tx: Tx, excludeId: string | null) {
  await tx
    .update(articles)
    // Nobody edited that article, so its date of change stays.
    .set({ featured: null, updatedAt: sql`${articles.updatedAt}` })
    .where(
      and(eq(articles.featured, "lead"), excludeId ? ne(articles.id, excludeId) : undefined)
    );
}

/**
 * Creates an article (id null) or updates one, and leaves it in `options.status`.
 * Saving and publishing are one step, so that nobody sends or publishes an older
 * text than the one in front of them.
 */
export async function saveArticle(
  id: string | null,
  input: ArticleInput,
  options: SaveOptions
): Promise<ActionResult<{ id: string; updatedAt: Date }>> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = articleInputSchema.safeParse(input);
  const parsedOptions = saveOptionsSchema.safeParse(options);
  const problem = parsed.error ?? parsedOptions.error;
  if (!parsed.success || !parsedOptions.success) {
    return { error: problem?.issues[0]?.message ?? "Something in the form isn’t valid." };
  }
  const data = parsed.data;
  const { status, note } = parsedOptions.data;

  const contentHtml = renderArticleContent(data.contentJson);
  if ((status === "in_review" || status === "published") && isBlank(contentHtml)) {
    return { error: "The article has no text yet. You can save it as a draft." };
  }

  const before = id ? await findArticle(id) : undefined;
  if (id && !before) return GONE;
  // The address follows the title until the article is published. After that people have it.
  const slug = before?.publishedAt
    ? before.slug
    : await uniqueArticleSlug(data.title, before?.id);

  const result = await db.transaction(async (tx) => {
    const existing = id ? await lockArticle(tx, id, user.id) : undefined;
    if (id && !existing) return GONE;
    const error = refusal(user.role, existing, parsedOptions.data);
    if (error) return { error };

    // Where a story stands on the front page isn't up to its writer. A Sub Admin's
    // form doesn't ask, and an answer that comes anyway is left out.
    const placement = canPublish(user.role)
      ? { featured: data.featured ?? null, isBreaking: data.isBreaking ?? false }
      : {};
    if (status === "published" && placement.featured === "lead") await clearOtherLeads(tx, id);

    const values = {
      slug,
      title: data.title,
      dek: data.dek || null,
      contentJson: data.contentJson,
      contentHtml,
      excerpt: data.excerpt || null,
      heroImageUrl: data.heroImageUrl || null,
      heroImageAlt: data.heroImageAlt || null,
      categoryId: data.categoryId,
      isPremium: data.isPremium,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
      // Any edit invalidates the cached Bangla translation: it is made again when
      // a reader next asks for it.
      titleBn: null,
      dekBn: null,
      contentHtmlBn: null,
      status,
      reviewNote: nextReviewNote(user.role, existing, parsedOptions.data),
      publishedAt: existing?.publishedAt ?? (status === "published" ? new Date() : null),
      ...placement,
    };
    const returning = { id: articles.id, updatedAt: articles.updatedAt };
    const [saved] = existing
      ? await tx.update(articles).set(values).where(eq(articles.id, existing.id)).returning(returning)
      : await tx.insert(articles).values(values).returning(returning);

    if (existing) {
      await tx.delete(articleTags).where(eq(articleTags.articleId, saved.id));
    } else {
      await tx.insert(articleAuthors).values({ articleId: saved.id, userId: user.id, position: 1 });
    }
    if (data.tagIds.length > 0) {
      await tx
        .insert(articleTags)
        .values(data.tagIds.map((tagId) => ({ articleId: saved.id, tagId })));
    }

    const save = {
      kind: "article",
      id: saved.id,
      title: data.title,
      from: existing?.status ?? null,
      to: status,
      note,
    } as const;
    await logSave(user, save, tx);
    return { saved, save, writerIds: existing?.writerIds ?? [user.id] };
  });
  if ("error" in result) return result;

  const { saved, save, writerIds } = result;
  announceSave(user, { ...save, path: studioPath(saved.id), writerIds });
  revalidatePath("/", "layout");
  return saved;
}

/** For a writer who wants to change an article that is waiting for approval. */
export async function takeBackArticle(id: string): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);

  const error = await db.transaction(async (tx) => {
    const article = await lockArticle(tx, id, user.id);
    if (!article) return GONE;
    if (article.status !== "in_review" || !article.isMine) {
      return { error: "It isn’t waiting for approval any more. Reload the page to see why." };
    }
    await tx.update(articles).set({ status: "draft" }).where(eq(articles.id, id));
    await logSave(
      user,
      { kind: "article", id, title: article.title, from: "in_review", to: "draft" },
      tx
    );
  });
  if (error) return error;

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);

  const error = await db.transaction(async (tx) => {
    const article = await lockArticle(tx, id, user.id);
    if (!article) return GONE;
    if (!canDelete(user.role, { ...article, wasPublic: Boolean(article.publishedAt) })) {
      return { error: "Only a Super Admin can delete it now." };
    }
    await tx.delete(articles).where(eq(articles.id, id));
    await logActivity(
      {
        action: "post.deleted",
        actor: user,
        target: { id, name: article.title },
        detail: { kind: "article" },
      },
      tx
    );
  });
  if (error) return error;

  // Not the page of the article itself: it would turn into "not found" under the
  // person who is just leaving it.
  revalidatePath("/studio/articles");
  return { ok: true };
}
