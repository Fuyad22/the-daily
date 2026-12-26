import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { episodePath, toTrack } from "@/lib/podcasts/paths";
import type { EpisodeWithShow } from "@/lib/podcasts/public";
import { VideoIcon } from "./icons";
import { PlayButton } from "./play-button";

/** Listen and Watch, whichever the episode has. */
export function EpisodeActions({
  item,
  linkToVideo = false,
}: {
  item: EpisodeWithShow;
  /** For pages that don't show the video themselves. */
  linkToVideo?: boolean;
}) {
  const { episode, show } = item;
  const track = toTrack(item);
  const showVideoLink = linkToVideo && episode.youtubeId;
  if (!track && !showVideoLink) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {track && <PlayButton track={track} variant="pill" />}
      {showVideoLink && (
        <Link
          href={episodePath(show, episode)}
          className={buttonVariants({ variant: track ? "secondary" : "primary" })}
        >
          <VideoIcon className="h-4 w-4" />
          Watch
        </Link>
      )}
    </div>
  );
}
