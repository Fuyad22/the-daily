"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { formatClock } from "@/lib/format";
import { langOf } from "@/lib/lang";
import { SITE_NAME } from "@/lib/site";
import { CloseIcon, PauseIcon, PlayIcon, SkipIcon } from "./icons";
import { ShowCover } from "./show-cover";

export type Track = {
  id: string;
  title: string;
  showTitle: string;
  href: string;
  audioUrl: string;
  imageUrl: string | null;
  durationSeconds: number | null;
};

type Player = {
  trackId: string | null;
  playing: boolean;
  /** The YouTube video on screen. Starting it stops the audio, and vice versa. */
  videoId: string | null;
  toggle: (track: Track) => void;
  playVideo: (videoId: string) => void;
  stopVideo: () => void;
};

const PlayerContext = createContext<Player | null>(null);

export function usePlayer(): Player {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer must be used inside PodcastPlayer");
  return player;
}

const BACK_SECONDS = 15;
const FORWARD_SECONDS = 30;
const SPEEDS = [1, 1.25, 1.5, 2];

// The listener's place in each episode. Storage can be blocked or full, and
// losing the place is better than losing playback, so failures are ignored.
const positionKey = (trackId: string) => `podcast-position:${trackId}`;

function readPosition(trackId: string): number {
  try {
    return Number(localStorage.getItem(positionKey(trackId))) || 0;
  } catch {
    return 0;
  }
}

function savePosition(trackId: string, seconds: number) {
  if (seconds < 5) return;
  try {
    localStorage.setItem(positionKey(trackId), String(Math.floor(seconds)));
  } catch {}
}

function clearPosition(trackId: string) {
  try {
    localStorage.removeItem(positionKey(trackId));
  } catch {}
}

/**
 * Wraps the reader site. The audio element lives here, in the layout, so an
 * episode keeps playing while the reader moves between pages.
 */
export function PodcastPlayer({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [videoId, setVideoId] = useState<string | null>(null);

  const play = useCallback(() => {
    setVideoId(null);
    // Rejects when the listener switches episodes before this one has loaded.
    // Real failures arrive through the element's error event.
    audioRef.current?.play().catch(() => {});
  }, []);

  const toggle = useCallback(
    (next: Track) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (track?.id === next.id && !failed) {
        if (audio.paused) play();
        else audio.pause();
        return;
      }

      setTrack(next);
      setTime(0);
      setDuration(next.durationSeconds ?? 0);
      setLoading(true);
      setFailed(false);
      audio.src = next.audioUrl;
      play();
    },
    [track, failed, play]
  );

  const playVideo = useCallback((id: string) => {
    audioRef.current?.pause();
    setVideoId(id);
  }, []);

  const stopVideo = useCallback(() => setVideoId(null), []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const end = Number.isFinite(audio.duration) ? audio.duration : 0;
    audio.currentTime = Math.min(Math.max(0, seconds), end);
    setTime(audio.currentTime);
  }, []);

  const skip = useCallback(
    (seconds: number) => seek((audioRef.current?.currentTime ?? 0) + seconds),
    [seek]
  );

  function changeSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (audioRef.current) {
      // The default survives loading another episode, the current rate doesn't.
      audioRef.current.defaultPlaybackRate = next;
      audioRef.current.playbackRate = next;
    }
  }

  function close() {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setTrack(null);
    setPlaying(false);
  }

  // Title, artwork and buttons on the phone's lock screen.
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.showTitle,
      album: SITE_NAME,
      artwork: track.imageUrl ? [{ src: track.imageUrl }] : [],
    });
    session.setActionHandler("play", play);
    session.setActionHandler("pause", () => audioRef.current?.pause());
    session.setActionHandler("seekbackward", () => skip(-BACK_SECONDS));
    session.setActionHandler("seekforward", () => skip(FORWARD_SECONDS));
    return () => {
      session.metadata = null;
      for (const action of ["play", "pause", "seekbackward", "seekforward"] as const) {
        session.setActionHandler(action, null);
      }
    };
  }, [track, play, skip]);

  const trackId = track?.id ?? null;
  const player = useMemo(
    () => ({ trackId, playing, videoId, toggle, playVideo, stopVideo }),
    [trackId, playing, videoId, toggle, playVideo, stopVideo]
  );

  const length = Math.max(1, Math.floor(duration));
  const position = Math.min(Math.floor(time), length);

  return (
    <PlayerContext.Provider value={player}>
      {children}

      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={(event) => {
          setPlaying(false);
          if (track) savePosition(track.id, event.currentTarget.currentTime);
        }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onLoadedMetadata={(event) => {
          const audio = event.currentTarget;
          const saved = track ? readPosition(track.id) : 0;
          if (saved > 0 && saved < audio.duration - 15) audio.currentTime = saved;
        }}
        onDurationChange={(event) => {
          if (Number.isFinite(event.currentTarget.duration)) {
            setDuration(event.currentTarget.duration);
          }
        }}
        onTimeUpdate={(event) => {
          const { currentTime } = event.currentTarget;
          setTime(currentTime);
          if (track && Math.floor(currentTime) % 5 === 0) savePosition(track.id, currentTime);
        }}
        onEnded={() => {
          if (track) clearPosition(track.id);
        }}
        onError={() => {
          setFailed(true);
          setPlaying(false);
          setLoading(false);
        }}
      />

      {track && (
        <>
          {/* Keeps the end of the page clear of the bar. */}
          <div aria-hidden="true" className="h-28 sm:h-20" />
          <section
            aria-label="Podcast player"
            className="fixed inset-x-0 bottom-0 z-40 border-t-4 border-double border-ink bg-paper"
          >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 sm:flex-nowrap sm:gap-x-6 sm:px-6">
              {track.imageUrl && <ShowCover url={track.imageUrl} className="h-11 w-11 shrink-0" />}
              <div className="min-w-0 flex-1 sm:w-56 sm:flex-none lg:w-72">
                <Link
                  href={track.href}
                  lang={langOf(track.title)}
                  className="block truncate font-display text-[15px] font-semibold text-ink hover:text-accent"
                >
                  {track.title}
                </Link>
                <p lang={langOf(track.showTitle)} className="truncate text-xs text-muted">
                  {track.showTitle}
                </p>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
                <BarButton label="Back 15 seconds" onClick={() => skip(-BACK_SECONDS)}>
                  <SkipIcon seconds={BACK_SECONDS} className="h-6 w-6" />
                </BarButton>
                <button
                  type="button"
                  onClick={() => toggle(track)}
                  aria-label={playing ? "Pause" : "Play"}
                  aria-busy={loading && playing}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-paper hover:bg-ink/85"
                >
                  {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                </button>
                <BarButton label="Forward 30 seconds" onClick={() => skip(FORWARD_SECONDS)}>
                  <SkipIcon seconds={FORWARD_SECONDS} forward className="h-6 w-6" />
                </BarButton>
              </div>

              <div className="order-last flex w-full items-center gap-3 text-xs tabular-nums text-muted sm:order-none sm:w-auto sm:flex-1">
                {failed ? (
                  <p role="alert" className="py-1 text-danger">
                    This episode didn&rsquo;t load. Check your connection and press play again.
                  </p>
                ) : (
                  <>
                    <span className="min-w-10 text-right">
                      {loading && playing ? "Loading" : formatClock(position)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={length}
                      value={position}
                      onChange={(event) => seek(Number(event.target.value))}
                      aria-label="Position in episode"
                      aria-valuetext={`${formatClock(position)} of ${formatClock(duration)}`}
                      style={{ "--played": `${(position / length) * 100}%` } as CSSProperties}
                      className="scrubber min-w-0 flex-1"
                    />
                    <span className="min-w-10">{formatClock(duration)}</span>
                  </>
                )}
                <button
                  type="button"
                  onClick={changeSpeed}
                  aria-label={`Speed: ${speed} times. Change it`}
                  className="w-12 shrink-0 cursor-pointer rounded-sm border border-line py-1 text-center font-semibold text-ink hover:border-ink"
                >
                  {speed}×
                </button>
              </div>

              <BarButton label="Close player" onClick={close}>
                <CloseIcon className="h-5 w-5" />
              </BarButton>
            </div>
          </section>
        </>
      )}
    </PlayerContext.Provider>
  );
}

function BarButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-black/[0.05]"
    >
      {children}
    </button>
  );
}
