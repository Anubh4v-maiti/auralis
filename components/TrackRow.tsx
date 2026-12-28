"use client";

import { motion } from "framer-motion";
import { Music2, Pause, Play, Trash2 } from "lucide-react";
import type { Track } from "@/lib/types";
import { cn, providerLabel } from "@/lib/utils";
import { usePlayer } from "@/store/player";
import AddToPlaylistButton from "./AddToPlaylistButton";
import HeartButton from "./HeartButton";

export default function TrackRow({
  track,
  index,
  onPlay,
  onRemove,
  removeLabel = "Remove",
  subtitle,
  showProvider = true,
}: {
  track: Track;
  index: number;
  onPlay: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  subtitle?: string;
  showProvider?: boolean;
}) {
  const playing = usePlayer((state) => state.playing);
  const toggle = usePlayer((state) => state.toggle);
  const current = usePlayer((state) => state.queue[state.index]);

  const isCurrent =
    current?.provider === track.provider && current?.id === track.id;
  const isPlaying = isCurrent && playing;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.035, 0.35) }}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors sm:gap-4 sm:px-3",
        isCurrent ? "bg-mustard/35" : "hover:bg-paper-2",
      )}
    >
      {isCurrent ? (
        <span className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-full bg-vermilion" />
      ) : null}

      <button
        type="button"
        onClick={() => (isCurrent ? toggle() : onPlay())}
        aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] text-ink/35 transition-colors hover:text-ink sm:h-10 sm:w-10"
      >
        <span className={cn("tabular-nums", isPlaying && "opacity-0")}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center rounded-lg border border-ink bg-vermilion text-paper",
            isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          )}
        </span>
      </button>

      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink/15 bg-paper-2 sm:h-12 sm:w-12">
        {track.thumbnail ? (
          <img
            src={track.thumbnail}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            <Music2 className="h-5 w-5 text-ink/25" />
          </span>
        )}
        {isPlaying ? (
          <span className="absolute inset-0 flex items-end justify-center gap-[2px] bg-ink/60 pb-1.5">
            {[0, 1, 2].map((bar) => (
              <span
                key={bar}
                className="eq-bar w-[2px] rounded-full bg-paper"
                style={{ height: "10px", animationDelay: `${bar * 0.14}s` }}
              />
            ))}
          </span>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => (isCurrent ? toggle() : onPlay())}
        className="min-w-0 flex-1 text-left"
      >
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "truncate text-sm font-medium",
              isCurrent ? "text-ink" : "text-ink",
            )}
          >
            {track.title}
          </span>
          {showProvider ? (
            <span className="hidden shrink-0 rounded-full border border-ink/20 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-ink/45 sm:inline">
              {providerLabel(track.provider)}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-xs text-ink-soft">
          {subtitle ?? track.artist}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        <HeartButton track={track} size="sm" />
        <AddToPlaylistButton track={track} className="hidden sm:inline-flex" />
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={removeLabel}
            title={removeLabel}
            className="hidden h-8 w-8 items-center justify-center rounded-full text-ink/35 transition-colors hover:bg-vermilion/10 hover:text-vermilion sm:inline-flex"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
