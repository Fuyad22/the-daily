import type { Metadata } from "next";
import Link from "next/link";
import { ArticleForm } from "@/components/editor/article-form";
import { listCategories, listTags } from "@/lib/articles/data";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";

export const metadata: Metadata = { title: "New article" };

export default async function NewArticlePage() {
  const user = await requireRole(STAFF_ROLES);
  const [categories, tags] = await Promise.all([listCategories(), listTags()]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/studio/articles" className="text-sm text-muted hover:text-ink">
          Articles
        </Link>
        <h1 className="mt-1 font-display text-2xl font-semibold text-ink">New article</h1>
      </div>
      <ArticleForm
        categories={categories}
        tags={tags}
        canPublish={canPublish(user.role)}
        canUploadImages={isBlobConfigured()}
      />
    </div>
  );
}
