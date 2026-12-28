"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Play, SearchX, Shuffle } from "lucide-react";
import type { SearchResponse, Track } from "@/lib/types";
import { usePlayer } from "@/store/player";
import EmptyState from "./EmptyState";
import Hero from "./Hero";
import MoodGrid from "./MoodGrid";
import TrackCard from "./TrackCard";
import { TrackGridSkeleton } from "./Skeleton";

const SUGGESTIONS = [
  "Lo-fi beats",
  "Daft Punk",
  "Arijit Singh",
  "The Weeknd",
  "Taylor Swift",
  "Jazz classics",
  "Tame Impala",
  "Bollywood hits",
];

const RECENT_KEY = "auralis:recent-searches";

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);

  const playTracks = usePlayer((state) => state.playTracks);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(RECENT_KEY);
        if (stored) setRecent(JSON.parse(stored) as string[]);
      } catch {
        // Ignore malformed storage.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const remember = useCallback((term: string) => {
    setRecent((current) => {
      const next = [
        term,
        ...current.filter((item) => item.toLowerCase() !== term.toLowerCase()),
      ].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Storage can be unavailable in private mode.
      }
      return next;
    });
  }, []);

  async function runSearch(term: string, pageToken?: string) {
    const clean = term.trim();
    if (!clean) return;

    setError(null);
    setSubmitted(clean);
    setQuery(clean);

    if (pageToken) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setResults([]);
      setNextPageToken(null);
    }

    try {
      const params = new URLSearchParams({ q: clean });
      if (pageToken) params.set("pageToken", pageToken);

      const response = await fetch(`/api/search?${params.toString()}`);
      const data = (await response.json()) as SearchResponse;

      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Search failed. Please try again.");
      }

      setResults((current) =>
        pageToken ? [...current, ...data.results] : data.results,
      );
      setNextPageToken(data.nextPageToken ?? null);
      if (!pageToken) remember(clean);
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : "Search failed. Please try again.",
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  function shufflePlay() {
    if (results.length === 0) return;
    const state = usePlayer.getState();
    if (!state.shuffle) state.toggleShuffle();
    state.playTracks(results, Math.floor(Math.random() * results.length));
  }

  const showLanding = !submitted && !loading;

  return (
    <div>
      <Hero
        query={query}
        onQuery={setQuery}
        onSubmit={() => void runSearch(query)}
        loading={loading}
        suggestions={SUGGESTIONS}
        onSuggestion={(term) => {
          setQuery(term);
          void runSearch(term);
        }}
        recentSearches={recent}
        onClearRecent={() => {
          setRecent([]);
          try {
            window.localStorage.removeItem(RECENT_KEY);
          } catch {
            // Ignore.
          }
        }}
      />

      {showLanding ? <MoodGrid onPick={(term) => void runSearch(term)} /> : null}

      {error ? (
        <div className="mt-8 rounded-xl border border-vermilion/50 bg-vermilion/10 px-4 py-3.5 text-sm text-ink">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-9">
          <div className="mb-4 flex items-center gap-2 text-sm text-ink-soft">
            <Loader2 className="h-4 w-4 animate-spin text-vermilion" />
            Tuning the frequencies…
          </div>
          <TrackGridSkeleton count={8} />
        </div>
      ) : null}

      {!loading && results.length > 0 ? (
        <section className="mt-9">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-4">
            <div>
              <p className="label-mono text-vermilion">The results are in</p>
              <h2 className="mt-1 font-serif text-3xl leading-none tracking-tight text-ink">
                “{submitted}”
              </h2>
              <p className="label-mono mt-1.5 text-ink-soft">
                {results.length}
                {nextPageToken ? "+" : ""} tracks ready
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={shufflePlay} className="btn-outline">
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
              <button
                type="button"
                onClick={() => playTracks(results, 0)}
                className="btn-accent"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play all
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((track, index) => (
              <TrackCard
                key={`${track.provider}-${track.id}-${index}`}
                track={track}
                index={index}
                onPlay={() => playTracks(results, index)}
              />
            ))}
          </div>

          {nextPageToken ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => void runSearch(submitted, nextPageToken)}
                disabled={loadingMore}
                className="btn-outline disabled:opacity-60"
              >
                {loadingMore ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="text-lg leading-none">+</span>
                )}
                Load more
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {!loading && !error && submitted && results.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={SearchX}
            title="No tracks found"
            description={`Nothing came back for “${submitted}”. Try a different spelling, an artist name, or a mood like “late night jazz”.`}
          />
        </div>
      ) : null}
    </div>
  );
}
