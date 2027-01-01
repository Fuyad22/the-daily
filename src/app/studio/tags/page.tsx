import type { Metadata } from "next";
import { NameList } from "@/components/studio/name-list";
import { listTags } from "@/lib/articles/data";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { createTag, deleteTag } from "@/lib/taxonomy/actions";

export const metadata: Metadata = { title: "Tags" };

export default async function TagsPage() {
  const user = await requireRole(STAFF_ROLES);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Tags</h1>
        <p className="mt-1 text-[15px] text-muted">
          Topics that run through several sections. An article can have up to ten.
        </p>
      </div>
      <NameList
        items={await listTags()}
        addLabel="New tag"
        onAdd={createTag}
        onDelete={canPublish(user.role) ? deleteTag : undefined}
        deleteNote="It comes off every article that has it. The articles stay."
      />
    </div>
  );
}
