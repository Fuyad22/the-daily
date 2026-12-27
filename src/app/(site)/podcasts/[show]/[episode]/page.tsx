import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EpisodeActions } from "@/components/podcasts/episode-actions";
import { EpisodeFacts } from "@/components/podcasts/episode-facts";
import { EpisodeRow } from "@/components/podcasts/episode-row";
import { ShowCover } from "@/components/podcasts/show-cover";
import { YouTubePlayer } from "@/components/podcasts/youtube-player";
import { JsonLd } from "@/components/site/json-ld";
import { langOf, langOfBody } from "@/lib/lang";
import { cn } from "@/lib/cn";
import { episodePath, showPath } from "@/lib/podcasts/paths";
import { getPublishedEpisode, listPublishedEpisodes } from "@/lib/podcasts/public";
import { youTubeWatchUrl } from "@/lib/podcasts/youtube";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ show: string; episode: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slugs = await params;
  const item = await getPublishedEpisode(slugs.show, slugs.episode);
  if (!item) return {};

  const { episode, show } = item;
  const description = episode.summary ?? show.description.slice(0, 200);
  const cover = episode.imageUrl ?? show.coverImageUrl;
  const images = cover ? [cover] : undefined;
  return {
    title: `${episode.title} | ${show.title}`,
    description,
    alternates: { canonical: episodePath(show, episode) },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: episode.title,
      description,
      url: episodePath(show, episode),
      publishedTime: episode.publishedAt?.toISOString(),
      images,
      audio: episode.audioUrl ?? undefined,
    },
    twitter: { card: "summary", title: episode.title, description, images },
  };
}

export default async function EpisodePage({ params }: Props) {
  const slugs = await params;
  const item = await getPublishedEpisode(slugs.show, slugs.episode);
  if (!item) notFound();

  const { episode, show } = item;
  const cover = episode.imageUrl ?? show.coverImageUrl;
  const more = await listPublishedEpisodes({
    showId: show.id,
    excludeId: episode.id,
    limit: 4,
  });

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "PodcastEpisode",
          name: episode.title,
          description: episode.summary ?? undefined,
          url: `${SITE_URL}${episodePath(show, episode)}`,
          image: cover ?? undefined,
          datePublished: episode.publishedAt?.toISOString(),
          episodeNumber: episode.episodeNumber ?? undefined,
          timeRequired: episode.durationSeconds ? `PT${episode.durationSeconds}S` : undefined,
          associatedMedia: episode.audioUrl
            ? {
                "@type": "AudioObject",
                contentUrl: episode.audioUrl,
                encodingFormat: episode.audioType ?? undefined,
              }
            : undefined,
          video: episode.youtubeId
            ? {
                "@type": "VideoObject",
                name: episode.title,
                description: episode.summary ?? episode.title,
                thumbnailUrl: `https://i.ytimg.com/vi/${episode.youtubeId}/hqdefault.jpg`,
                uploadDate: episode.publishedAt?.toISOString(),
                url: youTubeWatchUrl(episode.youtubeId),
              }
            : undefined,
          partOfSeries: {
            "@type": "PodcastSeries",
            name: show.title,
            url: `${SITE_URL}${showPath(show)}`,
          },
        }}
      />

      <header className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        {cover && <ShowCover url={cover} className="h-32 w-32 shrink-0 sm:h-44 sm:w-44" />}
        <div className="flex min-w-0 flex-col items-start gap-4">
          <Link href={showPath(show)} lang={langOf(show.title)} className="label text-ink">
            {show.title}
          </Link>
          <h1
            lang={langOf(episode.title)}
            className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl"
          >
            {episode.title}
          </h1>
          <EpisodeFacts episode={episode} className="text-sm" />
          <EpisodeActions item={item} />
        </div>
      </header>

      {episode.youtubeId && (
        <div className="mt-10">
          <YouTubePlayer videoId={episode.youtubeId} title={episode.title} />
        </div>
      )}

      {(episode.summary || episode.notesHtml) && (
        <section aria-label="About this episode" className="mt-10 border-t border-line pt-8">
          {episode.summary && (
            <p lang={langOf(episode.summary)} className="font-serif text-xl text-ink">
              {episode.summary}
            </p>
          )}
          {episode.notesHtml && (
            <div
              lang={langOfBody(episode.notesHtml)}
              className={cn("prose-article no-drop-cap", episode.summary && "mt-6")}
              dangerouslySetInnerHTML={{ __html: episode.notesHtml }}
            />
          )}
        </section>
      )}

      {more.length > 0 && (
        <section aria-labelledby="more" className="mt-14 border-t border-line pt-8">
          <h2
            id="more"
            lang={langOf(show.title)}
            className="mb-6 font-display text-2xl font-semibold text-ink"
          >
            More from {show.title}
          </h2>
          <ul>
            {more.map((other) => (
              <EpisodeRow key={other.episode.id} item={other} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
