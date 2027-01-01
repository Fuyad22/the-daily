import type { Metadata } from "next";
import { ActivityList } from "@/components/studio/activity-list";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pager } from "@/components/ui/pager";
import { listActivity } from "@/lib/activity";
import { ACTIVITY_GROUPS, type ActivityGroup } from "@/lib/activity/labels";
import { requireRole } from "@/lib/auth/dal";
import { pageNumber, param, withQuery } from "@/lib/paging";

export const metadata: Metadata = { title: "Activity" };

const PATH = "/studio/activity";

export default async function ActivityPage({ searchParams }: PageProps<"/studio/activity">) {
  await requireRole(["super_admin"]);

  const query = await searchParams;
  const page = pageNumber(query.page);
  const requested = param(query.show);
  const group = requested in ACTIVITY_GROUPS ? (requested as ActivityGroup) : undefined;

  const { entries, hasMore } = await listActivity({ group, page });

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Activity</h1>
        <p className="mt-1 text-[15px] text-muted">
          What your staff did, and anything that went wrong. Nobody can edit this list.
        </p>
      </div>
      <FilterTabs
        label="What to show"
        tabs={[["", "Everything"], ...Object.entries(ACTIVITY_GROUPS)].map(([value, label]) => ({
          href: withQuery(PATH, { show: value }),
          label,
          isCurrent: value === (group ?? ""),
        }))}
      />
      {entries.length === 0 ? (
        <p className="border-t border-line py-6 text-[15px] text-muted">Nothing here yet.</p>
      ) : (
        <ActivityList entries={entries} />
      )}
      <Pager
        page={page}
        hasMore={hasMore}
        hrefFor={(next) => withQuery(PATH, { show: group, page: next })}
      />
    </div>
  );
}
