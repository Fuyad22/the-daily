import Link from "next/link";
import { langOf } from "@/lib/lang";
import { episodePath, showPath, toTrack } from "@/lib/podcasts/paths";
import type { EpisodeWithShow } from "@/lib/podcasts/public";
import { EpisodeFacts } from "./episode-facts";
import { VideoIcon } from "./icons";
import { PlayButton } from "./play-button";

export function EpisodeRow({
  item,
  withShow = false,
  withSummary = false,
}: {
  item: EpisodeWithShow;
  withShow?: boolean;
  withSummary?: boolean;
}) {
  const { episode, show } = item;
  const track = toTrack(item);
  const href = episodePath(show, episode);

  return (
    <li className="flex items-start gap-4 border-t border-line py-5 first:border-t-0 first:pt-0">
      {track ? (
        <PlayButton track={track} variant="icon" />
      ) : (
        <Link
          href={href}
          aria-label={`Watch: ${episode.title}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          <VideoIcon className="h-4 w-4" />
        </Link>
      )}
      <div className="min-w-0">
        {withShow && (
          <Link href={showPath(show)} lang={langOf(show.title)} className="label text-ink">
            {show.title}
          </Link>
        )}
        <h3
          lang={langOf(episode.title)}
          className="font-display text-lg font-semibold leading-snug text-ink"
        >
          <Link href={href} className="hover:text-accent">
            {episode.title}
          </Link>
        </h3>
        {withSummary && episode.summary && (
          <p
            lang={langOf(episode.summary)}
            className="mt-1.5 line-clamp-2 max-w-2xl font-serif text-sm text-muted"
          >
            {episode.summary}
          </p>
        )}
        <EpisodeFacts episode={episode} className="mt-1.5 text-xs" />
      </div>
    </li>
  );
}
