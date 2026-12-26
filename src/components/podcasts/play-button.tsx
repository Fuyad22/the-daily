"use client";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { PauseIcon, PlayIcon } from "./icons";
import { usePlayer, type Track } from "./player";

export function PlayButton({ track, variant }: { track: Track; variant: "icon" | "pill" }) {
  const { trackId, playing, toggle } = usePlayer();
  const isPlaying = playing && trackId === track.id;
  const Icon = isPlaying ? PauseIcon : PlayIcon;

  if (variant === "pill") {
    return (
      <button type="button" onClick={() => toggle(track)} className={buttonVariants()}>
        <Icon className="h-3.5 w-3.5" />
        {isPlaying ? "Pause" : "Listen"}
        <span className="sr-only">: {track.title}</span>
        {!isPlaying && track.durationSeconds && (
          <span className="font-normal opacity-75">{formatDuration(track.durationSeconds)}</span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggle(track)}
      aria-label={`${isPlaying ? "Pause" : "Play"}: ${track.title}`}
      className={cn(
        "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink transition-colors hover:bg-ink hover:text-paper",
        isPlaying ? "bg-ink text-paper" : "text-ink"
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
