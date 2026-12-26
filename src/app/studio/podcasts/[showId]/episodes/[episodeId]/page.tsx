import Link from "next/link";
import { notFound } from "next/navigation";
import { PodcastEpisodeForm } from "@/components/editor/podcast-episode-form";
import { PodcastStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { EDITORIAL_ROLES, requireRole } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { getEpisodeForStudio } from "@/lib/podcasts/data";
import { episodePath } from "@/lib/podcasts/paths";
import { getPublishedEpisode } from "@/lib/podcasts/public";

export default async function StudioEpisodePage({
  params,
}: {
  params: Promise<{ showId: string; episodeId: string }>;
}) {
  await requireRole(EDITORIAL_ROLES);
  const { showId, episodeId } = await params;
  const found = await getEpisodeForStudio(episodeId);
  if (!found || found.showId !== showId) notFound();

  const { show, ...episode } = found;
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
          <PodcastStatusPill status={episode.status} publishedAt={episode.publishedAt} />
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

      {episode.status === "published" && show.status === "draft" && (
        <p className="max-w-3xl rounded-lg bg-premium-bg px-4 py-3 text-sm text-ink">
          Readers can&rsquo;t see this episode yet, because its show is still a draft.{" "}
          <Link href={`/studio/podcasts/${show.id}`} className="font-semibold underline">
            Publish the show
          </Link>
        </p>
      )}

      <PodcastEpisodeForm
        showId={show.id}
        episode={episode}
        canUploadImages={isBlobConfigured()}
      />
    </div>
  );
}
