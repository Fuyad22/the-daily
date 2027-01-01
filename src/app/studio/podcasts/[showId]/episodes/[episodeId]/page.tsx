import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PodcastEpisodeForm } from "@/components/editor/podcast-episode-form";
import { PostStatusPill } from "@/components/status-pill";
import { Facts } from "@/components/studio/facts";
import { LockedNotice, ReviewNote } from "@/components/studio/post-notices";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { formatDateTime, formatDuration } from "@/lib/format";
import { langOfBody } from "@/lib/lang";
import { takeBackPodcast } from "@/lib/podcasts/actions";
import { getEpisodeForStudio } from "@/lib/podcasts/data";
import { episodePath } from "@/lib/podcasts/paths";
import { getPublishedEpisode, type PodcastEpisode } from "@/lib/podcasts/public";
import { youTubeWatchUrl } from "@/lib/podcasts/youtube";
import { canDelete, canEdit } from "@/lib/publishing/rules";

export const metadata: Metadata = { title: "Episode" };

export default async function StudioEpisodePage({
  params,
}: PageProps<"/studio/podcasts/[showId]/episodes/[episodeId]">) {
  const user = await requireRole(STAFF_ROLES);
  const { showId, episodeId } = await params;
  const found = await getEpisodeForStudio(episodeId);
  if (!found || found.showId !== showId) notFound();

  const { show, creator, ...episode } = found;
  const post = {
    status: episode.status,
    isMine: episode.createdBy === user.id,
    wasPublic: Boolean(episode.firstPublishedAt),
  };
  const isPublic = Boolean(await getPublishedEpisode(show.slug, episode.slug));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex max-w-3xl flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/studio/podcasts/${show.id}`} className="text-sm text-muted hover:text-ink">
            {show.title}
          </Link>
          <h1 className="mb-3 mt-1 font-display text-2xl font-semibold text-ink">
            {episode.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-muted">
            <PostStatusPill post={episode} />
            {!post.isMine && creator && <span>Started by {creator.name}</span>}
          </div>
        </div>
        {isPublic && (
          <Link
            href={episodePath(show, episode)}
            className={buttonVariants({ variant: "secondary" })}
          >
            View on site
          </Link>
        )}
      </div>

      <ReviewNote status={episode.status} note={episode.reviewNote} />

      {episode.status === "published" && show.status !== "published" && (
        <Notice tone="warning" className="max-w-3xl">
          Readers can’t see this episode yet, because its show isn’t published.{" "}
          <Link href={`/studio/podcasts/${show.id}`} className="font-semibold underline">
            Open the show
          </Link>
        </Notice>
      )}

      {canEdit(user.role, post) ? (
        <PodcastEpisodeForm
          showId={show.id}
          episode={episode}
          canPublish={canPublish(user.role)}
          canDelete={canDelete(user.role, post)}
          canUploadImages={isBlobConfigured()}
        />
      ) : (
        <>
          <LockedNotice
            post={post}
            onTakeBack={takeBackPodcast.bind(null, "episode", episode.id)}
          />
          <EpisodeFacts episode={episode} />
        </>
      )}
    </div>
  );
}

function EpisodeFacts({ episode }: { episode: PodcastEpisode }) {
  const { notesHtml, youtubeId } = episode;
  return (
    <>
      <Facts
        rows={[
          ["Summary", episode.summary],
          [
            "Audio",
            episode.audioUrl && (
              <audio controls preload="none" src={episode.audioUrl} className="w-full" />
            ),
          ],
          ["Length", episode.durationSeconds && formatDuration(episode.durationSeconds)],
          [
            "YouTube",
            youtubeId && (
              <a href={youTubeWatchUrl(youtubeId)} className="underline underline-offset-4">
                {youTubeWatchUrl(youtubeId)}
              </a>
            ),
          ],
          ["Release date", episode.publishedAt && formatDateTime(episode.publishedAt)],
          ["Season", episode.seasonNumber],
          ["Episode", episode.episodeNumber],
        ]}
      />
      {notesHtml && (
        <div
          lang={langOfBody(notesHtml)}
          className="prose-article max-w-2xl"
          dangerouslySetInnerHTML={{ __html: notesHtml }}
        />
      )}
    </>
  );
}
