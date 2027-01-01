import type { Metadata } from "next";
import Link from "next/link";
import { PostStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pager } from "@/components/ui/pager";
import { SearchForm } from "@/components/ui/search-form";
import { listArticlesForStudio } from "@/lib/articles/list";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/format";
import { pageNumber, param, withQuery } from "@/lib/paging";

export const metadata: Metadata = { title: "Articles" };

const PATH = "/studio/articles";
const STATUSES = {
  "": "All",
  draft: "Drafts",
  in_review: "Waiting for approval",
  published: "Published",
  archived: "Archived",
} as const;

export default async function StudioArticlesPage({ searchParams }: PageProps<"/studio/articles">) {
  const user = await requireRole(STAFF_ROLES);

  const query = await searchParams;
  const q = param(query.q);
  const page = pageNumber(query.page);
  const requested = param(query.status) as keyof typeof STATUSES;
  const status = requested in STATUSES ? requested : "";

  const { articles, hasMore } = await listArticlesForStudio({
    authorId: canPublish(user.role) ? undefined : user.id,
    status: status || undefined,
    search: q,
    page,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-ink">Articles</h1>
        <Link href="/studio/articles/new" className={buttonVariants()}>
          New article
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          label="Status"
          tabs={Object.entries(STATUSES).map(([value, label]) => ({
            href: withQuery(PATH, { status: value, q }),
            label,
            isCurrent: value === status,
          }))}
        />
        <SearchForm action={PATH} label="Search by title" query={q} keep={{ status }} />
      </div>

      {articles.length === 0 ? (
        <p className="border-t border-line py-6 text-[15px] text-muted">
          {q || status ? "No articles match." : "No articles yet."}
        </p>
      ) : (
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-line text-[13px] text-muted">
            <tr>
              <th className="pb-2 pr-4 font-medium">Title</th>
              <th className="hidden pb-2 pr-4 font-medium md:table-cell">Written by</th>
              <th className="hidden pb-2 pr-4 font-medium lg:table-cell">Changed</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((article) => (
              <tr key={article.id} className="border-b border-line align-top">
                <td className="py-3.5 pr-4">
                  <Link
                    href={`/studio/articles/${article.id}/edit`}
                    className="font-medium text-ink hover:text-accent"
                  >
                    {article.title}
                  </Link>
                  <span className="mt-1 flex flex-wrap gap-x-2 text-[13px] text-muted">
                    {article.category.name}
                    {article.featured === "lead" && <strong>Front page lead</strong>}
                    {article.featured === "headline" && <strong>Front page headline</strong>}
                    {article.isBreaking && <strong className="text-danger">Breaking</strong>}
                  </span>
                </td>
                <td className="hidden py-3.5 pr-4 text-muted md:table-cell">
                  {article.authors.map((author) => author.user.name).join(", ")}
                </td>
                <td className="hidden whitespace-nowrap py-3.5 pr-4 text-muted lg:table-cell">
                  {formatDateTime(article.updatedAt)}
                </td>
                <td className="py-3.5">
                  <PostStatusPill post={article} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Pager
        page={page}
        hasMore={hasMore}
        hrefFor={(next) => withQuery(PATH, { status, q, page: next })}
      />
    </div>
  );
}
