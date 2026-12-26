import type { Track } from "@/components/podcasts/player";
import type { EpisodeWithShow } from "./public";

export function showPath(show: { slug: string }): string {
  return `/podcasts/${show.slug}`;
}

export function episodePath(show: { slug: string }, episode: { slug: string }): string {
  return `/podcasts/${show.slug}/${episode.slug}`;
}

/** What the player needs to know about an episode. Null for video-only ones. */
export function toTrack({ episode, show }: EpisodeWithShow): Track | null {
  if (!episode.audioUrl) return null;
  return {
    id: episode.id,
    title: episode.title,
    showTitle: show.title,
    href: episodePath(show, episode),
    audioUrl: episode.audioUrl,
    imageUrl: episode.imageUrl ?? show.coverImageUrl,
    durationSeconds: episode.durationSeconds,
  };
}
