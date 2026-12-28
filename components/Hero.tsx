"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useSpring } from "framer-motion";
import {
  Clock3,
  Loader2,
  Search,
  TrendingUp,
  X,
} from "lucide-react";

const ROTATING_PLACEHOLDERS = [
  "Search “midnight drive”…",
  "Try an artist you love…",
  "What’s the mood tonight?",
  "Search “lo-fi focus”…",
  "Find a song for right now…",
];

const TICKER = [
  "Late night drives",
  "Lo-fi focus",
  "Afrobeats",
  "Bollywood classics",
  "Rock anthems",
  "Jazz lounge",
  "Record shop finds",
  "Upload your own",
];

export default function Hero({
  query,
  onQuery,
  onSubmit,
  loading,
  suggestions,
  onSuggestion,
  recentSearches,
  onClearRecent,
}: {
  query: string;
  onQuery: (value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  suggestions: string[];
  onSuggestion: (term: string) => void;
  recentSearches: string[];
  onClearRecent: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  const rotateX = useSpring(0, { stiffness: 110, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 110, damping: 18 });

  useEffect(() => {
    if (focused) return;
    const timer = window.setInterval(() => {
      setPlaceholderIndex((current) => (current + 1) % ROTATING_PLACEHOLDERS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [focused]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const placeholder = focused
    ? "Artist, song, album or mood…"
    : ROTATING_PLACEHOLDERS[placeholderIndex];

  return (
    <section className="relative">
      {/* Masthead */}
      <div className="label-mono flex items-center justify-between gap-4 border-b border-ink/12 pb-3 text-ink-soft">
        <span className="text-vermilion">Issue 01 — The listening room</span>
        <span className="hidden sm:block">Est. 2026 · Free to join</span>
        <span>Side A</span>
      </div>

      <div className="grid gap-10 pt-8 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:pt-12">
        <div>
          <p className="label-mono text-ink-soft">Your sound, reimagined</p>

          <h1 className="mt-4 font-serif text-[3.1rem] leading-[0.92] tracking-tight text-ink sm:text-[4rem] xl:text-[4.6rem]">
            Find your next
            <br />
            <span className="italic text-vermilion">obsession.</span>
          </h1>

          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-soft">
            Search the YouTube music catalogue, keep everything you love, and
            make it yours — playlists, uploads, one beautiful player.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="mt-7 max-w-xl"
          >
            <div className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-paper-3 p-1.5 shadow-[5px_5px_0_0_#15130f] transition-shadow focus-within:shadow-[7px_7px_0_0_#15130f]">
              <span className="ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-paper">
                <Search className="h-4 w-4" />
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={placeholder}
                aria-label="Search music"
                className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-ink outline-none placeholder:text-ink/35 sm:text-base"
              />
              <kbd className="mr-1 hidden rounded-md border border-ink/20 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink-soft sm:block">
                /
              </kbd>
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="btn-accent shrink-0 rounded-xl px-4 py-2.5 disabled:opacity-40 sm:px-5"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="label-mono inline-flex items-center gap-1.5 text-ink-soft">
              <TrendingUp className="h-3.5 w-3.5" />
              Trending
            </span>
            {suggestions.slice(0, 5).map((suggestion, index) => (
              <motion.button
                key={suggestion}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + index * 0.04 }}
                onClick={() => onSuggestion(suggestion)}
                className="rounded-full border border-ink/25 bg-paper-3 px-3 py-1.5 text-xs font-medium text-ink/75 transition-colors hover:border-ink hover:bg-mustard"
              >
                {suggestion}
              </motion.button>
            ))}
          </div>

          {recentSearches.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="label-mono inline-flex items-center gap-1.5 text-ink-soft">
                <Clock3 className="h-3.5 w-3.5" />
                Recent
              </span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onSuggestion(term)}
                  className="rounded-full border border-ink/15 px-2.5 py-1 text-[11px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={onClearRecent}
                aria-label="Clear recent searches"
                className="rounded-full p-1 text-ink/30 transition-colors hover:text-vermilion"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Record sleeve visual ---------------------------------------- */}
        <div
          className="relative mx-auto hidden aspect-square w-full max-w-[390px] sm:block"
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            rotateY.set(x * 16);
            rotateX.set(-y * 16);
          }}
          onMouseLeave={() => {
            rotateX.set(0);
            rotateY.set(0);
          }}
        >
          <motion.div
            style={{ rotateX, rotateY, transformPerspective: 1000 }}
            className="relative h-full w-full"
          >
            {/* Spinning record peeking out from the sleeve */}
            <div className="absolute right-0 top-1/2 aspect-square w-[64%] -translate-y-1/2">
              <div className="animate-spin-vinyl relative h-full w-full rounded-full border-2 border-ink bg-ink shadow-[8px_8px_0_0_rgba(21,19,15,0.25)]">
                <div className="absolute inset-[6%] rounded-full bg-[repeating-radial-gradient(circle_at_50%_50%,rgba(251,248,241,0.16)_0_1px,transparent_1px_6px)]" />
                <div className="absolute inset-[32%] flex flex-col items-center justify-center rounded-full border border-ink bg-vermilion">
                  <span className="font-serif text-2xl leading-none text-paper">
                    Auralis
                  </span>
                  <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.22em] text-paper/80">
                    33⅓ RPM
                  </span>
                </div>
                <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/50 bg-ink" />
              </div>
            </div>

            {/* Sleeve */}
            <div className="absolute left-0 top-1/2 flex aspect-square w-[68%] -translate-y-1/2 -rotate-3 flex-col justify-between rounded-lg border-2 border-ink bg-cobalt p-4 text-paper shadow-[8px_8px_0_0_#15130f]">
              <div className="label-mono flex items-center justify-between text-paper/75">
                <span>Auralis Records</span>
                <span>Vol. 01</span>
              </div>
              <div>
                <p className="font-serif text-[2.6rem] leading-[0.9] tracking-tight">
                  Late
                  <br />
                  <span className="italic text-mustard">night</span>
                </p>
                <p className="mt-3 max-w-[10rem] text-[11px] leading-snug text-paper/70">
                  Slow-burn selections for the hours after midnight.
                </p>
              </div>
              <div className="flex items-end justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ink bg-vermilion font-serif text-lg text-paper">
                  A
                </span>
                <span className="flex h-7 items-end gap-[3px] opacity-80">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
                    <span
                      key={bar}
                      className="w-[2px] bg-paper"
                      style={{ height: `${8 + ((bar * 7) % 18)}px` }}
                    />
                  ))}
                </span>
              </div>
            </div>

            {/* Stickers */}
            <div className="absolute -right-1 top-1 rotate-6 rounded-full border-2 border-ink bg-mustard px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink shadow-[3px_3px_0_0_#15130f]">
              33⅓ RPM
            </div>

            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-1 left-6 -rotate-2 flex items-center gap-2.5 rounded-xl border-2 border-ink bg-paper-3 px-3 py-2 shadow-[4px_4px_0_0_#15130f]"
            >
              <span className="flex h-5 items-end gap-[2px]">
                {[0, 1, 2, 3].map((bar) => (
                  <span
                    key={bar}
                    className="eq-bar w-[3px] rounded-sm bg-vermilion"
                    style={{ height: "14px", animationDelay: `${bar * 0.14}s` }}
                  />
                ))}
              </span>
              <span>
                <span className="block text-[11px] font-semibold text-ink">
                  Now spinning
                </span>
                <span className="label-mono block text-ink-soft">
                  Press space to pause
                </span>
              </span>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Ticker */}
      <div className="mt-9 overflow-hidden border-y-2 border-ink bg-ink py-2.5 text-paper">
        <div className="animate-marquee flex w-max items-center whitespace-nowrap font-serif text-lg">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
              {TICKER.map((item) => (
                <span key={item} className="flex items-center">
                  <span className="px-5">{item}</span>
                  <span className="text-vermilion">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
