"use client";

import { create } from "zustand";
import type { RepeatMode, Track } from "@/lib/types";

interface PlayerState {
  queue: Track[];
  /** Pre-shuffle order, so shuffle can be switched off losslessly. */
  originalQueue: Track[];
  index: number;
  playing: boolean;
  shuffle: boolean;
  repeat: RepeatMode;

  playTracks: (tracks: Track[], startIndex?: number) => void;
  playTrack: (track: Track) => void;
  toggle: () => void;
  setPlaying: (playing: boolean) => void;
  next: (auto?: boolean) => void;
  previous: () => void;
  jumpTo: (index: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  removeFromQueue: (track: Track) => void;
  clear: () => void;
}

function sameTrack(a: Track, b: Track) {
  return a.provider === b.provider && a.id === b.id;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  originalQueue: [],
  index: 0,
  playing: false,
  shuffle: false,
  repeat: "off",

  playTracks(tracks, startIndex = 0) {
    if (tracks.length === 0) {
      set({ queue: [], originalQueue: [], index: 0, playing: false });
      return;
    }
    const safeIndex = Math.min(Math.max(startIndex, 0), tracks.length - 1);
    const { shuffle } = get();

    if (shuffle) {
      const first = tracks[safeIndex];
      const rest = shuffleArray(tracks.filter((_, i) => i !== safeIndex));
      set({
        queue: [first, ...rest],
        originalQueue: tracks,
        index: 0,
        playing: true,
      });
      return;
    }

    set({
      queue: tracks,
      originalQueue: tracks,
      index: safeIndex,
      playing: true,
    });
  },

  playTrack(track) {
    const { queue, index } = get();
    const current = queue[index];

    if (current && sameTrack(current, track)) {
      set({ playing: true });
      return;
    }

    const existing = queue.findIndex((item) => sameTrack(item, track));
    if (existing >= 0) {
      set({ index: existing, playing: true });
      return;
    }

    set({
      queue: [...queue, track],
      originalQueue: [...get().originalQueue, track],
      index: queue.length,
      playing: true,
    });
  },

  toggle() {
    if (get().queue.length === 0) return;
    set({ playing: !get().playing });
  },

  setPlaying(playing) {
    set({ playing });
  },

  next(auto = false) {
    const { queue, index, repeat } = get();
    if (queue.length === 0) return;

    if (index < queue.length - 1) {
      set({ index: index + 1, playing: true });
      return;
    }

    if (repeat === "all" || !auto) {
      set({ index: 0, playing: true });
      return;
    }

    set({ playing: false });
  },

  previous() {
    const { queue, index } = get();
    if (queue.length === 0) return;

    if (index > 0) {
      set({ index: index - 1, playing: true });
      return;
    }

    set({ index: queue.length - 1, playing: true });
  },

  jumpTo(index) {
    const { queue } = get();
    if (index < 0 || index >= queue.length) return;
    set({ index, playing: true });
  },

  toggleShuffle() {
    const { shuffle, queue, index, originalQueue } = get();
    const current = queue[index];

    if (!shuffle) {
      const rest = shuffleArray(queue.filter((_, i) => i !== index));
      set({
        queue: current ? [current, ...rest] : rest,
        shuffle: true,
        index: 0,
      });
      return;
    }

    const restored = originalQueue.length > 0 ? originalQueue : queue;
    const restoredIndex = current
      ? restored.findIndex((item) => sameTrack(item, current))
      : 0;

    set({
      queue: restored,
      shuffle: false,
      index: restoredIndex >= 0 ? restoredIndex : 0,
    });
  },

  cycleRepeat() {
    const order: RepeatMode[] = ["off", "all", "one"];
    const current = get().repeat;
    set({ repeat: order[(order.indexOf(current) + 1) % order.length] });
  },

  removeFromQueue(track) {
    const { queue, originalQueue, index } = get();
    const removedAt = queue.findIndex((item) => sameTrack(item, track));
    if (removedAt === -1) return;

    const nextQueue = queue.filter((_, i) => i !== removedAt);
    const nextOriginal = originalQueue.filter((item) => !sameTrack(item, track));

    if (nextQueue.length === 0) {
      set({
        queue: [],
        originalQueue: nextOriginal,
        index: 0,
        playing: false,
      });
      return;
    }

    let nextIndex = index;
    if (removedAt < index) nextIndex = index - 1;
    if (removedAt === index) nextIndex = Math.min(index, nextQueue.length - 1);

    set({
      queue: nextQueue,
      originalQueue: nextOriginal,
      index: Math.max(0, Math.min(nextIndex, nextQueue.length - 1)),
    });
  },

  clear() {
    set({
      queue: [],
      originalQueue: [],
      index: 0,
      playing: false,
      shuffle: false,
      repeat: "off",
    });
  },
}));

/** Convenience selector for the track currently loaded in the bar. */
export function useCurrentTrack(): Track | null {
  return usePlayer((state) => state.queue[state.index] ?? null);
}
