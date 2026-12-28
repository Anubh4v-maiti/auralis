"use client";

import { motion } from "framer-motion";
import { Music2, Pause, Play } from "lucide-react";
import type { Track } from "@/lib/types";
import { cn, providerLabel } from "@/lib/utils";
import { usePlayer } from "@/store/player";
import AddToPlaylistButton from "./AddToPlaylistButton";
import HeartButton from "./HeartButton";

export default function TrackCard({
  track,
  index = 0,
  onPlay,
}: {
  track: Track;
  index?: number;
  onPlay?: () => void;
}) {
  const playTrack = usePlayer((state) => state.playTrack);
  const toggle = usePlayer((state) => state.toggle);
  const playing = usePlayer((state) => state.playing);
  const current = usePlayer((state) => state.queue[state.index]);

  const isCurrent =
    current?.provider === track.provider && current?.id === track.id;
  const isPlaying = isCurrent && playing;

  function handlePlay() {
    if (onPlay) {
      onPlay();
      return;
    }
    if (isCurrent) {
      toggle();
      return;
    }
    playTrack(track);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.045, 0.45),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative"
    >
      <div
        className={cn(
          "paper-card relative flex flex-col overflow-hidden bg-paper-3 p-3 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-ink group-hover:shadow-[6px_6px_0_0_#15130f]",
          isCurrent && "border-vermilion",
        )}
      >
        <button
          type="button"
          onClick={handlePlay}
          className="relative block aspect-square w-full overflow-hidden rounded-xl border border-ink/10 bg-paper-2"
          aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          {track.thumbnail ? (
            <img
              src={track.thumbnail}
              alt=""
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
              loading="lazy"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[repeating-linear-gradient(135deg,#e7dfcf_0_10px,#f1eadb_10px_20px)]">
              <Music2 className="h-10 w-10 text-ink/25" />
            </span>
          )}

          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center bg-ink/10 transition-opacity duration-300",
              isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-vermilion text-paper shadow-[3px_3px_0_0_#15130f]">
              {isPlaying ? (
                <Pause className="h-6 w-6 fill-current" />
              ) : (
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              )}
            </span>
          </span>

          {isPlaying ? (
            <span className="absolute bottom-2.5 left-2.5 flex h-5 items-end gap-[3px] rounded-md border border-ink/20 bg-paper-3 px-2 py-1">
              {[0, 1, 2].map((bar) => (
                <span
                  key={bar}
                  className="eq-bar w-[3px] rounded-full bg-vermilion"
                  style={{ height: "9px", animationDelay: `${bar * 0.15}s` }}
                />
              ))}
            </span>
          ) : null}

          <span className="absolute right-2.5 top-2.5 rounded-full border border-ink/20 bg-paper-3/95 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink/70">
            {providerLabel(track.provider)}
          </span>
        </button>

        <div className="mt-3.5 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-sm font-semibold text-ink"
              title={track.title}
            >
              {track.title}
            </p>
            <p
              className="mt-0.5 truncate text-xs text-ink-soft"
              title={track.artist}
            >
              {track.artist}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <HeartButton track={track} size="sm" />
            <AddToPlaylistButton track={track} />
          </div>
        </div>
      </div>
    </motion.article>
  );
}
