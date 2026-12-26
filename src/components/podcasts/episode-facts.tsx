import { Fragment } from "react";
import { cn } from "@/lib/cn";
import { formatArticleDate, formatDuration } from "@/lib/format";
import type { PodcastEpisode } from "@/lib/podcasts/public";

function episodeLabel(episode: PodcastEpisode): string | null {
  if (episode.episodeType === "trailer") return "Trailer";
  if (episode.episodeType === "bonus") return "Bonus";
  if (episode.episodeNumber === null) return null;
  return episode.seasonNumber === null
    ? `Episode ${episode.episodeNumber}`
    : `Season ${episode.seasonNumber}, episode ${episode.episodeNumber}`;
}

/** The small print under an episode's title. Lines wrap between facts, never inside one. */
export function EpisodeFacts({
  episode,
  className,
}: {
  episode: PodcastEpisode;
  className?: string;
}) {
  const facts = [
    episodeLabel(episode),
    episode.publishedAt && formatArticleDate(episode.publishedAt),
    episode.durationSeconds && formatDuration(episode.durationSeconds),
    episode.youtubeId && "Video",
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <p className={cn("text-muted", className)}>
      {facts.map((fact, index) => (
        <Fragment key={fact}>
          {index > 0 && "\u00a0· "}
          <span className="whitespace-nowrap">{fact}</span>
        </Fragment>
      ))}
    </p>
  );
}
