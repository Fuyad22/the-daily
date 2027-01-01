import type { Metadata } from "next";
import Link from "next/link";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { Pager } from "@/components/ui/pager";
import { SearchForm } from "@/components/ui/search-form";
import { isStaff, requireRole, roleLabel, roleOf } from "@/lib/auth/dal";
import { formatArticleDate } from "@/lib/format";
import { pageNumber, param, withQuery } from "@/lib/paging";
import { listPeople, PEOPLE_FILTERS, type PeopleFilter } from "@/lib/users/data";
import { PersonMarks } from "./person-marks";

export const metadata: Metadata = { title: "Users" };

const PATH = "/studio/users";

export default async function UsersPage({ searchParams }: PageProps<"/studio/users">) {
  const me = await requireRole(["super_admin"]);

  const query = await searchParams;
  const q = param(query.q);
  const page = pageNumber(query.page);
  const requested = param(query.show) as PeopleFilter;
  const show = requested in PEOPLE_FILTERS ? requested : "";

  const { people, total, hasMore } = await listPeople({ search: q, filter: show, page });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Users</h1>
        <p className="mt-1 text-[15px] text-muted">
          To add someone to your staff, ask them to create an account on the site. Then open them
          here and choose a role.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          label="Who to show"
          tabs={Object.entries(PEOPLE_FILTERS).map(([value, label]) => ({
            href: withQuery(PATH, { show: value, q }),
            label,
            isCurrent: value === show,
          }))}
        />
        <SearchForm action={PATH} label="Search by name or email" query={q} keep={{ show }} />
      </div>

      {people.length === 0 ? (
        <p className="border-t border-line py-6 text-[15px] text-muted">Nobody matches.</p>
      ) : (
        <>
          <p className="text-sm text-muted" role="status">
            {total} {total === 1 ? "person" : "people"}
          </p>
          <table className="-mt-3 w-full text-left text-[15px]">
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">Role</th>
                <th className="hidden pb-2 pr-4 font-medium md:table-cell">Two-step sign-in</th>
                <th className="hidden pb-2 font-medium lg:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id} className="border-b border-line align-top">
                  <td className="py-3.5 pr-4">
                    <Link
                      href={`${PATH}/${person.id}`}
                      className="font-medium text-ink hover:text-accent"
                    >
                      {person.name}
                      {person.id === me.id && " (you)"}
                    </Link>
                    <span className="mt-0.5 block break-all text-[13.5px] text-muted">
                      {person.email}
                    </span>
                    <PersonMarks person={person} />
                  </td>
                  <td className="whitespace-nowrap py-3.5 pr-4">{roleLabel(roleOf(person))}</td>
                  <td className="hidden py-3.5 pr-4 md:table-cell">
                    {person.twoFactorEnabled ? (
                      "On"
                    ) : isStaff(person) ? (
                      <span className="font-medium text-danger">Not set up</span>
                    ) : (
                      <span className="text-muted">Off</span>
                    )}
                  </td>
                  <td className="hidden whitespace-nowrap py-3.5 text-muted lg:table-cell">
                    {formatArticleDate(person.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <Pager
        page={page}
        hasMore={hasMore}
        hrefFor={(next) => withQuery(PATH, { show, q, page: next })}
      />
    </div>
  );
}
