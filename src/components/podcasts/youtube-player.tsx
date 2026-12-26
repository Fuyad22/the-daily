"use client";

import { useEffect } from "react";
import { PlayIcon } from "./icons";
import { usePlayer } from "./player";

/**
 * Shows YouTube's still image and only loads the real player when it's
 * pressed, so the page stays light and readers aren't tracked before then.
 */
export function YouTubePlayer({ videoId, title }: { videoId: string; title: string }) {
  const { videoId: activeId, playVideo, stopVideo } = usePlayer();

  // Leaving the page ends the video, so coming back doesn't start it again.
  useEffect(() => stopVideo, [stopVideo]);

  if (activeId === videoId) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="aspect-video w-full bg-ink"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => playVideo(videoId)}
      aria-label={`Play video: ${title}`}
      className="group relative block aspect-video w-full cursor-pointer overflow-hidden bg-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- already a small, cached file on YouTube's CDN */}
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt=""
        className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
      />
      <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-paper text-ink shadow-md transition-transform group-hover:scale-105">
        <PlayIcon className="h-6 w-6" />
      </span>
    </button>
  );
}
