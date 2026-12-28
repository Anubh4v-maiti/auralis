"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { trackKey } from "@/lib/utils";
import type { Track } from "@/lib/types";
import { useAuth } from "./AuthProvider";

interface LikesContextValue {
  likedKeys: Set<string>;
  loading: boolean;
  isLiked: (track: Track) => boolean;
  /** Toggles the like and returns the new state. Throws "AUTH_REQUIRED". */
  toggleLike: (track: Track) => Promise<boolean>;
}

const LikesContext = createContext<LikesContextValue | null>(null);

const EMPTY_KEYS = new Set<string>();

interface LikesState {
  userId: string | null;
  keys: Set<string>;
}

export function LikesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<LikesState>({
    userId: null,
    keys: EMPTY_KEYS,
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;

    let active = true;
    const supabase = getSupabase();
    const userId = user.id;

    (async () => {
      const { data, error } = await supabase
        .from("liked_tracks")
        .select("provider, track_id")
        .eq("user_id", userId);

      if (!active) return;

      if (error) {
        console.error("Failed to load likes:", error.message);
        setState({ userId, keys: EMPTY_KEYS });
        return;
      }

      setState({
        userId,
        keys: new Set(
          (data ?? []).map((row) =>
            trackKey({ provider: row.provider, id: row.track_id }),
          ),
        ),
      });
    })();

    return () => {
      active = false;
    };
  }, [user]);

  // If the cached set belongs to another (or no) user, report it as empty
  // instead of resetting state inside an effect.
  const likedKeys =
    user && state.userId === user.id ? state.keys : EMPTY_KEYS;
  const loading = Boolean(user) && state.userId !== user?.id;

  const isLiked = useCallback(
    (track: Track) => likedKeys.has(trackKey(track)),
    [likedKeys],
  );

  const toggleLike = useCallback(
    async (track: Track) => {
      if (!user) throw new Error("AUTH_REQUIRED");
      const supabase = getSupabase();
      const userId = user.id;
      const key = trackKey(track);
      const wasLiked = likedKeys.has(key);

      // Optimistic flip — reverted below if the request fails.
      const apply = (liked: boolean) =>
        setState((current) => {
          const base =
            current.userId === userId ? current.keys : new Set<string>();
          const next = new Set(base);
          if (liked) next.add(key);
          else next.delete(key);
          return { userId, keys: next };
        });

      apply(!wasLiked);

      const { error } = wasLiked
        ? await supabase
            .from("liked_tracks")
            .delete()
            .eq("user_id", userId)
            .eq("provider", track.provider)
            .eq("track_id", track.id)
        : await supabase.from("liked_tracks").insert({
            user_id: userId,
            provider: track.provider,
            track_id: track.id,
            title: track.title,
            artist: track.artist,
            thumbnail: track.thumbnail,
          });

      if (error) {
        apply(wasLiked);
        throw error;
      }

      return !wasLiked;
    },
    [likedKeys, user],
  );

  const value = useMemo<LikesContextValue>(
    () => ({ likedKeys, loading, isLiked, toggleLike }),
    [likedKeys, loading, isLiked, toggleLike],
  );

  return <LikesContext.Provider value={value}>{children}</LikesContext.Provider>;
}

export function useLikes() {
  const context = useContext(LikesContext);
  if (!context) {
    throw new Error("useLikes must be used inside <LikesProvider>.");
  }
  return context;
}
