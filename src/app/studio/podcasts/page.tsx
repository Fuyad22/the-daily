import Link from "next/link";
import { PodcastStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { EDITORIAL_ROLES, requireRole } from "@/lib/auth/dal";
import { formatArticleDate } from "@/lib/format";
import { listShowsForStudio } from "@/lib/podcasts/data";

export default async function StudioPodcastsPage() {
  await requireRole(EDITORIAL_ROLES);
  const shows = await listShowsForStudio();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Podcasts</h1>
        <Link href="/studio/podcasts/new" className={buttonVariants()}>
          New show
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {shows.length === 0 ? (
          <p className="max-w-xl px-5 py-6 text-sm text-muted">
            No shows yet. A show is the podcast itself, such as a daily news briefing. You create it
            once, then add episodes to it.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Show</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Episodes</th>
                <th className="px-5 py-3 font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody>
              {shows.map((show) => (
                <tr key={show.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3">
                    <Link
                      href={`/studio/podcasts/${show.id}`}
                      className="font-medium text-ink hover:text-accent"
                    >
                      {show.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <PodcastStatusPill status={show.status} />
                  </td>
                  <td className="px-5 py-3 text-muted">{show.episodes.length}</td>
                  <td className="px-5 py-3 text-muted">{formatArticleDate(show.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
