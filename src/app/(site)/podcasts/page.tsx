import type { Metadata } from "next";
import Link from "next/link";
import { EpisodeActions } from "@/components/podcasts/episode-actions";
import { EpisodeFacts } from "@/components/podcasts/episode-facts";
import { EpisodeRow } from "@/components/podcasts/episode-row";
import { ShowCover } from "@/components/podcasts/show-cover";
import { ListingHeader } from "@/components/site/listing-header";
import { langOf } from "@/lib/lang";
import { episodePath, showPath } from "@/lib/podcasts/paths";
import {
  listPublishedEpisodes,
  listPublishedShows,
  type EpisodeWithShow,
  type PodcastShow,
} from "@/lib/podcasts/public";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Podcasts",
  description: `Listen to podcasts from ${SITE_NAME}.`,
  alternates: { canonical: "/podcasts" },
};

export default async function PodcastsPage() {
  const [shows, episodes] = await Promise.all([
    listPublishedShows(),
    listPublishedEpisodes({ limit: 13 }),
  ]);
  const [latest, ...earlier] = episodes;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <ListingHeader eyebrow={SITE_NAME} title="Podcasts" />

      {shows.length === 0 && <p className="text-muted">No podcasts yet.</p>}
      {latest && <LatestEpisode item={latest} />}

      <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-3">
        {earlier.length > 0 && (
          <section aria-labelledby="earlier" className="lg:col-span-2">
            <h2 id="earlier" className="mb-6 font-display text-2xl font-semibold text-ink">
              Earlier episodes
            </h2>
            <ul>
              {earlier.map((item) => (
                <EpisodeRow key={item.episode.id} item={item} withShow withSummary />
              ))}
            </ul>
          </section>
        )}
        {shows.length > 0 && (
          <section
            aria-labelledby="shows"
            className={
              earlier.length > 0 ? "lg:border-l lg:border-line lg:pl-10" : "lg:col-span-2"
            }
          >
            <h2 id="shows" className="mb-6 font-display text-2xl font-semibold text-ink">
              {shows.length === 1 ? "The show" : "Our shows"}
            </h2>
            <ul className="flex flex-col gap-6">
              {shows.map((show) => (
                <ShowItem key={show.id} show={show} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

function LatestEpisode({ item }: { item: EpisodeWithShow }) {
  const { episode, show } = item;
  const cover = episode.imageUrl ?? show.coverImageUrl;

  return (
    <section className="mb-12 grid gap-8 border-b border-line pb-12 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-12">
      {cover && (
        <Link href={episodePath(show, episode)} tabIndex={-1} aria-hidden="true">
          <ShowCover url={cover} className="w-full" />
        </Link>
      )}
      <div className="flex flex-col items-start justify-center gap-4">
        <Link href={showPath(show)} lang={langOf(show.title)} className="label text-ink">
          {show.title}
        </Link>
        <h2
          lang={langOf(episode.title)}
          className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl"
        >
          <Link href={episodePath(show, episode)} className="hover:text-accent">
            {episode.title}
          </Link>
        </h2>
        {episode.summary && (
          <p lang={langOf(episode.summary)} className="font-serif text-lg text-muted">
            {episode.summary}
          </p>
        )}
        <EpisodeFacts episode={episode} className="text-sm" />
        <EpisodeActions item={item} linkToVideo />
      </div>
    </section>
  );
}

function ShowItem({ show }: { show: PodcastShow }) {
  return (
    <li>
      <Link href={showPath(show)} className="group flex items-start gap-4">
        {show.coverImageUrl && (
          <ShowCover url={show.coverImageUrl} className="h-20 w-20 shrink-0" />
        )}
        <div className="min-w-0">
          <h3
            lang={langOf(show.title)}
            className="font-display text-lg font-semibold leading-snug text-ink group-hover:text-accent"
          >
            {show.title}
          </h3>
          <p
            lang={langOf(show.description)}
            className="mt-1 line-clamp-3 font-serif text-sm text-muted"
          >
            {show.description}
          </p>
        </div>
      </Link>
    </li>
  );
}
