"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import YouTube, {
  type YouTubeEvent,
  type YouTubePlayer,
  type YouTubeProps,
} from "react-youtube";
import {
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { usePlayer } from "@/store/player";
import { cn } from "@/lib/utils";
import HeartButton from "./HeartButton";
import AddToPlaylistButton from "./AddToPlaylistButton";
import ProgressBar from "./ProgressBar";

const YOUTUBE_OPTS = {
  height: "120",
  width: "120",
  playerVars: {
    autoplay: 1,
    controls: 0,
    disablekb: 1,
    fs: 0,
    modestbranding: 1,
    rel: 0,
    playsinline: 1,
    iv_load_policy: 3,
  },
} satisfies YouTubeProps["opts"];

interface Timeline {
  key: string;
  position: number;
  duration: number;
  error: string | null;
}

function patchTimeline(
  key: string,
  patch: Partial<Omit<Timeline, "key">>,
): (current: Timeline) => Timeline {
  return (current) => ({
    ...(current.key === key
      ? current
      : { key, position: 0, duration: 0, error: null }),
    ...patch,
    key,
  });
}

export default function PlayerBar() {
  const queue = usePlayer((state) => state.queue);
  const index = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  const shuffle = usePlayer((state) => state.shuffle);
  const repeat = usePlayer((state) => state.repeat);
  const toggle = usePlayer((state) => state.toggle);
  const next = usePlayer((state) => state.next);
  const previous = usePlayer((state) => state.previous);
  const toggleShuffle = usePlayer((state) => state.toggleShuffle);
  const cycleRepeat = usePlayer((state) => state.cycleRepeat);

  const track = queue[index] ?? null;
  const isYoutube = track?.provider === "youtube";

  const ytRef = useRef<YouTubePlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const trackKey = track ? `${track.provider}:${track.id}` : "idle";
  const [timeline, setTimeline] = useState<Timeline>({
    key: "idle",
    position: 0,
    duration: 0,
    error: null,
  });
  const timelineCurrent = timeline.key === trackKey;
  const position = timelineCurrent ? timeline.position : 0;
  const duration = timelineCurrent ? timeline.duration : 0;
  const playerError = timelineCurrent ? timeline.error : null;

  useEffect(() => {
    const player = ytRef.current;
    if (!player || !isYoutube) return;
    try {
      if (playing) player.playVideo();
      else player.pauseVideo();
    } catch {
      // Player not fully ready yet — onReady will catch up.
    }
  }, [playing, isYoutube, track?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || track?.provider !== "upload") return;
    if (playing) {
      void audio.play().catch(() => {
        setTimeline(
          patchTimeline(trackKey, {
            error: "Playback was blocked by the browser — press play again.",
          }),
        );
      });
    } else {
      audio.pause();
    }
  }, [playing, track?.provider, track?.id, trackKey]);

  useEffect(() => {
    if (!playing || !isYoutube) return;
    const interval = window.setInterval(() => {
      const player = ytRef.current;
      if (!player) return;
      try {
        const current = player.getCurrentTime();
        const total = player.getDuration();
        if (typeof current === "number") {
          setTimeline(patchTimeline(trackKey, { position: current }));
        }
        if (typeof total === "number" && total > 0) {
          setTimeline(patchTimeline(trackKey, { duration: total }));
        }
      } catch {
        // Ignore transient API errors while buffering.
      }
    }, 400);
    return () => window.clearInterval(interval);
  }, [playing, isYoutube, trackKey]);

  const handleEnded = useCallback(() => {
    const state = usePlayer.getState();
    const currentTrack = state.queue[state.index];

    if (state.repeat === "one") {
      if (currentTrack?.provider === "youtube") {
        ytRef.current?.seekTo(0, true);
        ytRef.current?.playVideo();
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current.play();
      }
      return;
    }

    state.next(true);
  }, []);

  function handleReady(event: YouTubeEvent) {
    ytRef.current = event.target;
    const total = event.target.getDuration();
    if (typeof total === "number" && total > 0) {
      setTimeline(patchTimeline(trackKey, { duration: total }));
    }
    if (usePlayer.getState().playing) {
      try {
        event.target.playVideo();
      } catch {
        // Ignore — the play effect will retry on the next state change.
      }
    }
  }

  function handleStateChange(event: YouTubeEvent<number>) {
    if (event.data === 0) handleEnded();
    if (event.data === 1) {
      const total = event.target.getDuration();
      if (typeof total === "number" && total > 0) {
        setTimeline(patchTimeline(trackKey, { duration: total }));
      }
    }
  }

  function handleSeek(fraction: number) {
    if (!track) return;

    if (track.provider === "youtube") {
      const player = ytRef.current;
      if (!player || duration <= 0) return;
      const target = fraction * duration;
      player.seekTo(target, true);
      setTimeline(patchTimeline(trackKey, { position: target }));
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    const total = Number.isFinite(audio.duration) ? audio.duration : duration;
    const target = fraction * total;
    if (Number.isFinite(target)) {
      audio.currentTime = target;
      setTimeline(patchTimeline(trackKey, { position: target }));
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (usePlayer.getState().queue.length === 0) return;
      event.preventDefault();
      usePlayer.getState().toggle();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const repeatActive = repeat !== "off";

  return (
    <div className="fixed inset-x-0 bottom-0 z-40">
      <div className="px-1 md:hidden">
        <ProgressBar
          position={position}
          duration={duration}
          onSeek={handleSeek}
          compact
        />
      </div>

      <div className="relative border-t-2 border-ink bg-ink text-paper shadow-[0_-18px_50px_-24px_rgba(21,19,15,0.65)]">
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-vermilion" />

        <div className="relative mx-auto flex h-[84px] max-w-[1600px] items-center gap-2 px-3 sm:gap-3 md:h-24 md:gap-6 md:px-6">
          {/* Track meta */}
          <div className="flex min-w-0 flex-1 items-center gap-3 md:w-64 md:flex-none lg:w-72">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={track ? `${track.provider}-${track.id}` : "idle"}
                initial={{ rotate: -18, scale: 0.82, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 18, scale: 0.82, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="relative h-12 w-12 shrink-0 md:h-14 md:w-14"
              >
                <div
                  className={cn(
                    "relative h-full w-full overflow-hidden rounded-full border border-paper/20 bg-[#0d0b08]",
                    playing && track ? "animate-spin-vinyl" : "",
                  )}
                >
                  {track?.thumbnail ? (
                    <img
                      src={track.thumbnail}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-[repeating-radial-gradient(circle_at_50%_50%,rgba(251,248,241,0.18)_0_1px,transparent_1px_6px)]">
                      <Music2 className="h-5 w-5 text-paper/35" />
                    </span>
                  )}
                  <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/40 bg-ink" />
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-paper">
                  {track?.title ?? "Nothing playing"}
                </p>
                {playing && track ? (
                  <span className="hidden h-3 items-end gap-[2px] sm:flex">
                    {[0, 1, 2].map((bar) => (
                      <span
                        key={bar}
                        className="eq-bar w-[2px] rounded-full bg-mustard"
                        style={{ height: "100%", animationDelay: `${bar * 0.16}s` }}
                      />
                    ))}
                  </span>
                ) : null}
              </div>
              <p
                className={cn(
                  "mt-0.5 truncate text-xs",
                  playerError ? "text-rose" : "text-paper/55",
                )}
                title={playerError ?? track?.artist}
              >
                {playerError ?? track?.artist ?? "Pick a track to get started"}
              </p>
            </div>
          </div>

          {/* Transport */}
          <div className="flex flex-col items-center gap-1.5 md:flex-1">
            <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
              <button
                type="button"
                onClick={previous}
                disabled={!track}
                aria-label="Previous track"
                className="flex h-9 w-9 items-center justify-center rounded-full text-paper/65 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
              >
                <SkipBack className="h-[18px] w-[18px] fill-current" />
              </button>

              <motion.button
                type="button"
                onClick={toggle}
                disabled={!track}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.88 }}
                transition={{ type: "spring", stiffness: 420, damping: 16 }}
                aria-label={playing ? "Pause" : "Play"}
                className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper/25 bg-vermilion text-paper shadow-[3px_3px_0_0_rgba(251,248,241,0.25)] disabled:opacity-40 md:h-12 md:w-12"
              >
                {playing ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => next()}
                disabled={!track}
                aria-label="Next track"
                className="flex h-9 w-9 items-center justify-center rounded-full text-paper/65 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
              >
                <SkipForward className="h-[18px] w-[18px] fill-current" />
              </button>
            </div>

            <div className="hidden w-full max-w-xl items-center gap-3 md:flex">
              <ProgressBar
                position={position}
                duration={duration}
                onSeek={handleSeek}
                showTimes
              />
            </div>
          </div>

          {/* Extras */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 md:w-64 md:justify-end lg:w-72">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
              aria-pressed={shuffle}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-paper/10",
                shuffle ? "text-mustard" : "text-paper/50 hover:text-paper",
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeat}`}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-paper/10",
                repeatActive ? "text-mustard" : "text-paper/50 hover:text-paper",
              )}
            >
              {repeat === "one" ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>

            {track ? (
              <>
                <span className="mx-1 hidden h-6 w-px bg-paper/15 sm:block" />
                <HeartButton track={track} size="sm" tone="dark" />
                <AddToPlaylistButton
                  track={track}
                  tone="dark"
                  className="hidden sm:inline-flex"
                />
              </>
            ) : null}
          </div>
        </div>
      </div>

      {isYoutube && track ? (
        <div
          aria-hidden
          className="pointer-events-none fixed left-[-9999px] top-0 h-1 w-1 overflow-hidden opacity-0"
        >
          <YouTube
            videoId={track.id}
            opts={YOUTUBE_OPTS}
            onReady={handleReady}
            onStateChange={handleStateChange}
            onError={() =>
              setTimeline(
                patchTimeline(trackKey, {
                  error:
                    "This YouTube track can't be embedded. Try another result.",
                }),
              )
            }
          />
        </div>
      ) : null}

      {track?.provider === "upload" && track.audioUrl ? (
        <audio
          ref={audioRef}
          src={track.audioUrl}
          preload="metadata"
          onLoadedMetadata={(event) => {
            const total = event.currentTarget.duration;
            if (Number.isFinite(total)) {
              setTimeline(patchTimeline(trackKey, { duration: total }));
            }
          }}
          onTimeUpdate={(event) => {
            const audio = event.currentTarget;
            const total = Number.isFinite(audio.duration)
              ? audio.duration
              : undefined;
            setTimeline(
              patchTimeline(trackKey, {
                position: audio.currentTime,
                ...(total !== undefined ? { duration: total } : {}),
              }),
            );
          }}
          onEnded={handleEnded}
          onError={() =>
            setTimeline(
              patchTimeline(trackKey, {
                error: "This upload could not be played.",
              }),
            )
          }
        />
      ) : null}
    </div>
  );
}
