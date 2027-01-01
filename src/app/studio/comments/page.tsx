import type { Metadata } from "next";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pager } from "@/components/ui/pager";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { listCommentsForModeration } from "@/lib/comments/data";
import { pageNumber, param, withQuery } from "@/lib/paging";
import { CommentItem } from "./comment-item";

export const metadata: Metadata = { title: "Comments" };

const PATH = "/studio/comments";
const TABS = {
  pending: "Waiting",
  approved: "Approved",
  rejected: "Rejected",
  spam: "Spam",
} as const;

export default async function StudioCommentsPage({ searchParams }: PageProps<"/studio/comments">) {
  await requireRole(STAFF_ROLES);

  const query = await searchParams;
  const page = pageNumber(query.page);
  const requested = param(query.status) as keyof typeof TABS;
  const status = requested in TABS ? requested : "pending";

  const { comments, hasMore } = await listCommentsForModeration(status, page);
  const hrefFor = (value: string, next?: number) =>
    withQuery(PATH, { status: value === "pending" ? "" : value, page: next });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Comments</h1>
        <p className="mt-1 text-[15px] text-muted">
          Readers see a comment once it is approved. You can change your mind later.
        </p>
      </div>
      <FilterTabs
        label="Which comments to show"
        tabs={Object.entries(TABS).map(([value, label]) => ({
          href: hrefFor(value),
          label,
          isCurrent: value === status,
        }))}
      />
      {comments.length === 0 ? (
        <p className="border-t border-line py-6 text-[15px] text-muted">
          {status === "pending" ? "Nothing is waiting for you." : "Nothing here."}
        </p>
      ) : (
        <ul className="border-t border-line">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </ul>
      )}
      <Pager page={page} hasMore={hasMore} hrefFor={(next) => hrefFor(status, next)} />
    </div>
  );
}
