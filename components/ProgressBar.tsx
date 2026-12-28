"use client";

import { useRef, useState } from "react";
import { cn, formatTime } from "@/lib/utils";

/**
 * Pointer-driven seek bar. Uses pointer capture so dragging keeps working
 * when the cursor leaves the bar.
 */
export default function ProgressBar({
  position,
  duration,
  onSeek,
  className,
  showTimes = false,
  compact = false,
}: {
  position: number;
  duration: number;
  onSeek: (fraction: number) => void;
  className?: string;
  showTimes?: boolean;
  compact?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const ratio = duration > 0 ? Math.min(Math.max(position / duration, 0), 1) : 0;

  function seekTo(clientX: number) {
    const element = trackRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0) return;
    const fraction = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    onSeek(fraction);
  }

  return (
    <div className={cn("flex w-full items-center gap-3", className)}>
      {showTimes ? (
        <span className="w-10 shrink-0 text-right font-mono text-[11px] tabular-nums text-paper/50">
          {formatTime(position)}
        </span>
      ) : null}

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.max(Math.round(duration), 0)}
        aria-valuenow={Math.round(position)}
        className={cn(
          "group relative flex-1 cursor-pointer touch-none select-none",
          compact ? "py-1" : "py-2.5",
        )}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          seekTo(event.clientX);
        }}
        onPointerMove={(event) => {
          if (dragging) seekTo(event.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(event) => {
          if (duration <= 0) return;
          if (event.key === "ArrowRight") {
            event.preventDefault();
            onSeek(Math.min(ratio + 0.05, 1));
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            onSeek(Math.max(ratio - 0.05, 0));
          }
        }}
      >
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-full bg-paper/20",
            compact ? "h-[3px]" : "h-1.5",
          )}
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#ff4a1c,#f5b833)]"
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <span
          className={cn(
            "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper transition-opacity",
            dragging ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
          style={{ left: `${ratio * 100}%` }}
        />
      </div>

      {showTimes ? (
        <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-paper/50">
          {formatTime(duration)}
        </span>
      ) : null}
    </div>
  );
}
