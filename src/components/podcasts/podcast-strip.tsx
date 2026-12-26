import Link from "next/link";
import { langOf } from "@/lib/lang";
import { episodePath, toTrack } from "@/lib/podcasts/paths";
import { listPublishedEpisodes } from "@/lib/podcasts/public";
import { EpisodeFacts } from "./episode-facts";
import { PlayButton } from "./play-button";
import { ShowCover } from "./show-cover";

/** The newest episodes on the homepage. Hidden until there is one. */
export async function PodcastStrip() {
  const episodes = await listPublishedEpisodes({ limit: 3 }).catch(() => []);
  if (episodes.length === 0) return null;

  return (
    <section aria-labelledby="podcasts" className="border-b border-line py-10">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id="podcasts" className="font-display text-2xl font-semibold text-ink">
          Podcasts
        </h2>
        <Link href="/podcasts" className="text-sm font-semibold text-ink hover:text-accent">
          All podcasts
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {episodes.map((item) => {
          const { episode, show } = item;
          const track = toTrack(item);
          const cover = episode.imageUrl ?? show.coverImageUrl;
          return (
            <li key={episode.id} className="flex items-start gap-4">
              {cover && <ShowCover url={cover} className="h-24 w-24 shrink-0" />}
              <div className="min-w-0 flex-1">
                <p lang={langOf(show.title)} className="label truncate text-ink">
                  {show.title}
                </p>
                <h3
                  lang={langOf(episode.title)}
                  className="mt-1 line-clamp-3 font-display text-lg font-semibold leading-snug text-ink"
                >
                  <Link href={episodePath(show, episode)} className="hover:text-accent">
                    {episode.title}
                  </Link>
                </h3>
                <EpisodeFacts episode={episode} className="mt-1.5 text-xs" />
              </div>
              {track && <PlayButton track={track} variant="icon" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
