import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleForm } from "@/components/editor/article-form";
import { PostStatusPill } from "@/components/status-pill";
import { LockedNotice, ReviewNote } from "@/components/studio/post-notices";
import { buttonVariants } from "@/components/ui/button";
import { takeBackArticle } from "@/lib/articles/actions";
import { getArticleForEdit, listCategories, listTags } from "@/lib/articles/data";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { langOfBody } from "@/lib/lang";
import { canDelete, canEdit } from "@/lib/publishing/rules";

export const metadata: Metadata = { title: "Article" };

export default async function EditArticlePage({ params }: PageProps<"/studio/articles/[id]/edit">) {
  const user = await requireRole(STAFF_ROLES);
  const { id } = await params;
  const article = await getArticleForEdit(id);
  if (!article) notFound();

  const post = {
    status: article.status,
    isMine: article.authors.some((author) => author.userId === user.id),
    wasPublic: Boolean(article.publishedAt),
  };
  // Until it is on the site, what someone else writes is between them and a Super Admin.
  if (!post.isMine && !canPublish(user.role)) notFound();

  const writers = article.authors.map((author) => author.user.name).join(", ");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex max-w-3xl flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/studio/articles" className="text-sm text-muted hover:text-ink">
            Articles
          </Link>
          <h1 className="mb-3 mt-1 font-display text-2xl font-semibold text-ink">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-muted">
            <PostStatusPill post={article} />
            {!post.isMine && writers && <span>Written by {writers}</span>}
          </div>
        </div>
        {article.status === "published" && (
          <Link
            href={`/articles/${article.slug}`}
            className={buttonVariants({ variant: "secondary" })}
          >
            View on site
          </Link>
        )}
      </div>

      <ReviewNote status={article.status} note={article.reviewNote} />

      {canEdit(user.role, post) ? (
        <ArticleForm
          article={{
            id: article.id,
            status: article.status,
            updatedAt: article.updatedAt,
            canDelete: canDelete(user.role, post),
          }}
          categories={await listCategories()}
          tags={await listTags()}
          canPublish={canPublish(user.role)}
          canUploadImages={isBlobConfigured()}
          initial={{
            title: article.title,
            dek: article.dek ?? undefined,
            contentJson: article.contentJson ?? undefined,
            excerpt: article.excerpt ?? undefined,
            heroImageUrl: article.heroImageUrl ?? undefined,
            heroImageAlt: article.heroImageAlt ?? undefined,
            categoryId: article.categoryId,
            tagIds: article.tags.map((tag) => tag.tagId),
            isPremium: article.isPremium,
            featured: article.featured,
            isBreaking: article.isBreaking,
            seoTitle: article.seoTitle ?? undefined,
            seoDescription: article.seoDescription ?? undefined,
          }}
        />
      ) : (
        <>
          <LockedNotice post={post} onTakeBack={takeBackArticle.bind(null, article.id)} />
          <ArticleText article={article} />
        </>
      )}
    </div>
  );
}

/** The article as readers get it, below its title. */
function ArticleText({
  article: { dek, heroImageUrl, heroImageAlt, contentHtml },
}: {
  article: {
    dek: string | null;
    heroImageUrl: string | null;
    heroImageAlt: string | null;
    contentHtml: string | null;
  };
}) {
  const html = contentHtml ?? "";
  return (
    <article className="flex max-w-2xl flex-col gap-6 border-t border-line pt-6">
      {dek && <p className="font-serif text-lg italic text-muted">{dek}</p>}
      {heroImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- editor-pasted URL, see article-card.tsx
        <img src={heroImageUrl} alt={heroImageAlt ?? ""} className="w-full" />
      )}
      <div
        lang={langOfBody(html)}
        className="prose-article"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  );
}
