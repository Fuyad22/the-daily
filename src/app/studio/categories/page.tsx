import type { Metadata } from "next";
import { NameList } from "@/components/studio/name-list";
import { listCategories } from "@/lib/articles/data";
import { requireRole } from "@/lib/auth/dal";
import { createCategory, deleteCategory } from "@/lib/taxonomy/actions";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireRole(["super_admin"]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Categories</h1>
        <p className="mt-1 text-[15px] text-muted">
          The sections in the menu at the top of the site. Every article is in one.
        </p>
      </div>
      <NameList
        items={await listCategories()}
        addLabel="New category"
        onAdd={createCategory}
        onDelete={deleteCategory}
        deleteNote="It leaves the menu. A category that still has articles can’t be deleted."
      />
    </div>
  );
}
