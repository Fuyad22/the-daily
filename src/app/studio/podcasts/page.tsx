import type { Metadata } from "next";
import Link from "next/link";
import { PostStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { formatArticleDate } from "@/lib/format";
import { listShowsForStudio } from "@/lib/podcasts/data";

export const metadata: Metadata = { title: "Podcasts" };

export default async function StudioPodcastsPage() {
  await requireRole(STAFF_ROLES);
  const shows = await listShowsForStudio();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Podcasts</h1>
        <Link href="/studio/podcasts/new" className={buttonVariants()}>
          New show
        </Link>
      </div>

      {shows.length === 0 ? (
        <p className="max-w-xl border-t border-line py-6 text-[15px] text-muted">
          No shows yet. A show is the podcast itself, such as a daily news briefing. You create it
          once, then add episodes to it.
        </p>
      ) : (
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-line text-[13px] text-muted">
            <tr>
              <th className="pb-2 pr-4 font-medium">Show</th>
              <th className="hidden pb-2 pr-4 font-medium sm:table-cell">Episodes</th>
              <th className="hidden pb-2 pr-4 font-medium md:table-cell">Changed</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {shows.map((show) => (
              <tr key={show.id} className="border-b border-line align-top">
                <td className="py-3.5 pr-4">
                  <Link
                    href={`/studio/podcasts/${show.id}`}
                    className="font-medium text-ink hover:text-accent"
                  >
                    {show.title}
                  </Link>
                </td>
                <td className="hidden py-3.5 pr-4 text-muted sm:table-cell">
                  {show.episodes.length}
                </td>
                <td className="hidden py-3.5 pr-4 text-muted md:table-cell">
                  {formatArticleDate(show.updatedAt)}
                </td>
                <td className="py-3.5">
                  <PostStatusPill post={show} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
