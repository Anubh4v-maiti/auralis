"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ListPlus, Loader2, Plus, X } from "lucide-react";
import type { Playlist, Track } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { useToast } from "./Toast";

export default function AddToPlaylistButton({
  track,
  className,
  tone = "light",
}: {
  track: Track;
  className?: string;
  tone?: "light" | "dark";
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function handleClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      router.push("/login");
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Add to playlist"
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
          tone === "dark"
            ? "border-paper/20 bg-transparent text-paper/60 hover:border-paper/50 hover:text-paper"
            : "border-ink/20 bg-paper-3/70 text-ink/55 hover:border-ink hover:text-ink",
          className,
        )}
      >
        <ListPlus className="h-4 w-4" />
      </button>
      <AddToPlaylistModal
        track={track}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

function AddToPlaylistModal({
  track,
  open,
  onClose,
}: {
  track: Track;
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { push } = useToast();
  const router = useRouter();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [memberOf, setMemberOf] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const supabase = getSupabase();

    const [playlistResult, memberResult] = await Promise.all([
      supabase
        .from("playlists")
        .select("id, user_id, name, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("playlist_tracks")
        .select("playlist_id")
        .eq("provider", track.provider)
        .eq("track_id", track.id),
    ]);

    if (playlistResult.error) {
      setError(playlistResult.error.message);
    } else {
      setPlaylists((playlistResult.data ?? []) as Playlist[]);
      setError(null);
    }
    if (!memberResult.error) {
      setMemberOf(
        new Set(
          (memberResult.data ?? []).map(
            (row: { playlist_id: string }) => row.playlist_id,
          ),
        ),
      );
    }
    setLoading(false);
  }, [track.id, track.provider, user]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  async function toggleMembership(playlist: Playlist) {
    if (!user || busyId) return;
    const supabase = getSupabase();
    const isMember = memberOf.has(playlist.id);
    setBusyId(playlist.id);
    setError(null);

    if (isMember) {
      const { error: deleteError } = await supabase
        .from("playlist_tracks")
        .delete()
        .eq("playlist_id", playlist.id)
        .eq("provider", track.provider)
        .eq("track_id", track.id);

      if (deleteError) {
        setError(deleteError.message);
      } else {
        setMemberOf((current) => {
          const next = new Set(current);
          next.delete(playlist.id);
          return next;
        });
        push({
          title: `Removed from ${playlist.name}`,
          description: track.title,
          tone: "info",
        });
      }
    } else {
      const { data: last } = await supabase
        .from("playlist_tracks")
        .select("position")
        .eq("playlist_id", playlist.id)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();

      const { error: insertError } = await supabase
        .from("playlist_tracks")
        .insert({
          playlist_id: playlist.id,
          provider: track.provider,
          track_id: track.id,
          title: track.title,
          artist: track.artist,
          thumbnail: track.thumbnail,
          position: ((last?.position as number | undefined) ?? -1) + 1,
        });

      if (insertError) {
        setError(insertError.message);
      } else {
        setMemberOf((current) => new Set(current).add(playlist.id));
        push({
          title: `Added to ${playlist.name}`,
          description: track.title,
          tone: "success",
        });
      }
    }
    setBusyId(null);
  }

  async function createPlaylist(event: React.FormEvent) {
    event.preventDefault();
    if (!user || creating) return;
    const name = newName.trim();
    if (!name) return;

    const supabase = getSupabase();
    setCreating(true);
    setError(null);

    const { data, error: createError } = await supabase
      .from("playlists")
      .insert({ user_id: user.id, name })
      .select("id, user_id, name, created_at")
      .single();

    if (createError || !data) {
      setError(createError?.message ?? "Could not create the playlist.");
      setCreating(false);
      return;
    }

    const created = data as Playlist;
    const { error: insertError } = await supabase
      .from("playlist_tracks")
      .insert({
        playlist_id: created.id,
        provider: track.provider,
        track_id: track.id,
        title: track.title,
        artist: track.artist,
        thumbnail: track.thumbnail,
        position: 0,
      });

    if (insertError) setError(insertError.message);

    setPlaylists((current) => [created, ...current]);
    setMemberOf((current) => new Set(current).add(created.id));
    setNewName("");
    setCreating(false);
    push({
      title: "Playlist created",
      description: `“${created.name}” now includes ${track.title}`,
      tone: "success",
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Add track to playlist"
        >
          <motion.div
            className="w-full max-w-md rounded-2xl border-2 border-ink bg-paper-3 p-5 text-ink shadow-[8px_8px_0_0_#15130f]"
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="label-mono text-vermilion">Add to playlist</p>
                <h2 className="mt-1 truncate font-serif text-2xl leading-tight">
                  {track.title}
                </h2>
                <p className="truncate text-xs text-ink-soft">{track.artist}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-full border border-ink/20 p-2 text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-soft">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading playlists…
                </div>
              ) : playlists.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink/25 px-4 py-8 text-center text-sm text-ink-soft">
                  No playlists yet — create your first one below.
                </p>
              ) : (
                playlists.map((playlist) => {
                  const member = memberOf.has(playlist.id);
                  return (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => void toggleMembership(playlist)}
                      disabled={busyId === playlist.id}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-ink/12 bg-paper px-3.5 py-2.5 text-left text-sm font-medium transition-colors hover:border-ink hover:bg-paper-2 disabled:opacity-60"
                    >
                      <span className="truncate">{playlist.name}</span>
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs",
                          member
                            ? "border-ink bg-vermilion text-paper"
                            : "border-ink/25 text-ink/40",
                        )}
                      >
                        {busyId === playlist.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : member ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {error ? (
              <p className="mt-3 rounded-xl border border-vermilion/40 bg-vermilion/10 px-3 py-2 text-xs text-ink">
                {error}
              </p>
            ) : null}

            <form onSubmit={createPlaylist} className="mt-4 flex gap-2">
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                maxLength={80}
                placeholder="New playlist name"
                className="min-w-0 flex-1 rounded-xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm outline-none transition-colors placeholder:text-ink/35 focus:border-ink"
              />
              <button
                type="submit"
                disabled={!newName.trim() || creating}
                className="btn-accent rounded-xl px-3.5 py-2.5 disabled:opacity-40"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                onClose();
                router.push("/playlists");
              }}
              className="mt-3 w-full text-center text-xs text-ink-soft transition-colors hover:text-ink"
            >
              Manage playlists →
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
