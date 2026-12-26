import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/editor/copy-button";
import { PodcastShowForm } from "@/components/editor/podcast-show-form";
import { PodcastStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { EDITORIAL_ROLES, requireRole } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { formatArticleDate, formatDuration } from "@/lib/format";
import { getShowForStudio } from "@/lib/podcasts/data";
import { feedUrl } from "@/lib/podcasts/feed";
import { showPath } from "@/lib/podcasts/paths";

export default async function StudioShowPage({
  params,
}: {
  params: Promise<{ showId: string }>;
}) {
  await requireRole(EDITORIAL_ROLES);
  const { showId } = await params;
  const show = await getShowForStudio(showId);
  if (!show) notFound();

  const { episodes, ...details } = show;
  const isPublished = show.status === "published";
  const isFeedReady =
    isPublished &&
    episodes.some((episode) => episode.status === "published" && episode.audioUrl);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/studio/podcasts" className="text-sm text-muted hover:text-ink">
            Podcasts
          </Link>
          <h1 className="mb-3 mt-1 font-display text-2xl font-semibold text-ink">{show.title}</h1>
          <PodcastStatusPill status={show.status} />
        </div>
        <div className="flex gap-3">
          {isPublished && (
            <Link href={showPath(show)} className={buttonVariants({ variant: "secondary" })}>
              View on site
            </Link>
          )}
          <Link href={`/studio/podcasts/${show.id}/episodes/new`} className={buttonVariants()}>
            New episode
          </Link>
        </div>
      </div>

      <section aria-labelledby="episodes" className="flex flex-col gap-4">
        <h2 id="episodes" className="font-display text-xl font-semibold text-ink">
          Episodes
        </h2>
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {episodes.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No episodes yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Title</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Release date</th>
                  <th className="px-5 py-3 font-semibold">Length</th>
                </tr>
              </thead>
              <tbody>
                {episodes.map((episode) => (
                  <tr key={episode.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">
                      <Link
                        href={`/studio/podcasts/${show.id}/episodes/${episode.id}`}
                        className="font-medium text-ink hover:text-accent"
                      >
                        {episode.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <PodcastStatusPill
                        status={episode.status}
                        publishedAt={episode.publishedAt}
                      />
                    </td>
                    <td className="px-5 py-3 text-muted">
                      {episode.publishedAt ? formatArticleDate(episode.publishedAt) : "Not set"}
                    </td>
                    <td className="px-5 py-3 text-muted">
                      {episode.durationSeconds
                        ? formatDuration(episode.durationSeconds)
                        : episode.audioUrl
                          ? "Unknown"
                          : "No audio"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section aria-labelledby="feed" className="flex max-w-3xl flex-col gap-3">
        <h2 id="feed" className="font-display text-xl font-semibold text-ink">
          Apple Podcasts and Spotify
        </h2>
        {isFeedReady ? (
          <>
            <p className="text-sm text-muted">
              Give this address to each of them once. New episodes then show up there on their own.
            </p>
            <div className="flex items-center gap-3">
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg border border-line bg-black/[0.03] px-3.5 py-2.5 text-[13px] text-ink">
                {feedUrl(show)}
              </code>
              <CopyButton text={feedUrl(show)} />
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
              <a
                href="https://podcastsconnect.apple.com"
                className="text-ink underline underline-offset-4 hover:text-accent"
              >
                Submit to Apple Podcasts
              </a>
              <a
                href="https://creators.spotify.com"
                className="text-ink underline underline-offset-4 hover:text-accent"
              >
                Submit to Spotify
              </a>
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">
            Publish the show and one episode with audio. The address to give them appears here.
          </p>
        )}
      </section>

      <section aria-labelledby="details" className="flex flex-col gap-6">
        <h2 id="details" className="font-display text-xl font-semibold text-ink">
          Show details
        </h2>
        <PodcastShowForm show={details} canUploadImages={isBlobConfigured()} />
      </section>
    </div>
  );
}
