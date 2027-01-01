import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/editor/copy-button";
import { PodcastShowForm } from "@/components/editor/podcast-show-form";
import { PostStatusPill } from "@/components/status-pill";
import { Facts } from "@/components/studio/facts";
import { LockedNotice, ReviewNote } from "@/components/studio/post-notices";
import { buttonVariants } from "@/components/ui/button";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { formatArticleDate, formatDuration } from "@/lib/format";
import { takeBackPodcast } from "@/lib/podcasts/actions";
import { getShowForStudio } from "@/lib/podcasts/data";
import { feedUrl } from "@/lib/podcasts/feed";
import { showPath } from "@/lib/podcasts/paths";
import { canDelete, canEdit } from "@/lib/publishing/rules";

export const metadata: Metadata = { title: "Podcast show" };

export default async function StudioShowPage({ params }: PageProps<"/studio/podcasts/[showId]">) {
  const user = await requireRole(STAFF_ROLES);
  const { showId } = await params;
  const show = await getShowForStudio(showId);
  if (!show) notFound();

  const { episodes, creator, ...details } = show;
  const post = {
    status: show.status,
    isMine: show.createdBy === user.id,
    wasPublic: Boolean(show.firstPublishedAt),
  };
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-muted">
            <PostStatusPill post={show} />
            {!post.isMine && creator && <span>Started by {creator.name}</span>}
          </div>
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
        {episodes.length === 0 ? (
          <p className="border-t border-line py-6 text-[15px] text-muted">No episodes yet.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                <th className="pb-2 pr-4 font-medium">Title</th>
                <th className="hidden pb-2 pr-4 font-medium sm:table-cell">Release date</th>
                <th className="hidden pb-2 pr-4 font-medium md:table-cell">Length</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {episodes.map((episode) => (
                <tr key={episode.id} className="border-b border-line align-top">
                  <td className="py-3.5 pr-4">
                    <Link
                      href={`/studio/podcasts/${show.id}/episodes/${episode.id}`}
                      className="font-medium text-ink hover:text-accent"
                    >
                      {episode.title}
                    </Link>
                  </td>
                  <td className="hidden py-3.5 pr-4 text-muted sm:table-cell">
                    {episode.publishedAt ? formatArticleDate(episode.publishedAt) : "Not set"}
                  </td>
                  <td className="hidden py-3.5 pr-4 text-muted md:table-cell">
                    {episode.durationSeconds
                      ? formatDuration(episode.durationSeconds)
                      : episode.audioUrl
                        ? "Unknown"
                        : "No audio"}
                  </td>
                  <td className="py-3.5">
                    <PostStatusPill post={episode} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {canPublish(user.role) && (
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
      )}

      <section aria-labelledby="details" className="flex flex-col gap-6">
        <h2 id="details" className="font-display text-xl font-semibold text-ink">
          Show details
        </h2>
        <ReviewNote status={show.status} note={show.reviewNote} />
        {canEdit(user.role, post) ? (
          <PodcastShowForm
            show={details}
            canPublish={canPublish(user.role)}
            canDelete={canDelete(user.role, post)}
            canUploadImages={isBlobConfigured()}
          />
        ) : (
          <>
            <LockedNotice post={post} onTakeBack={takeBackPodcast.bind(null, "show", show.id)} />
            <Facts
              rows={[
                ["Description", show.description],
                ["Hosts", show.hosts],
                ["Category", show.category],
                ["Language", show.language === "bn" ? "Bangla" : "English"],
              ]}
            />
          </>
        )}
      </section>
    </div>
  );
}
