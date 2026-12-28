"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Loader2,
  ListMusic,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import type { Playlist, PlaylistTrackRow, Track } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import { withSignedAudio } from "@/lib/supabase/storage";
import { usePlayer } from "@/store/player";
import { useToast } from "./Toast";
import ConfirmDialog from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import TrackRow from "./TrackRow";
import { TrackRowSkeleton } from "./Skeleton";

interface Entry {
  row: PlaylistTrackRow;
  track: Track;
}

export default function PlaylistDetailClient({
  playlistId,
}: {
  playlistId: string;
}) {
  const router = useRouter();
  const playTracks = usePlayer((state) => state.playTracks);
  const { push } = useToast();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();

    const [playlistResult, tracksResult] = await Promise.all([
      supabase
        .from("playlists")
        .select("id, user_id, name, created_at")
        .eq("id", playlistId)
        .maybeSingle(),
      supabase
        .from("playlist_tracks")
        .select("*")
        .eq("playlist_id", playlistId)
        .order("position", { ascending: true }),
    ]);

    if (playlistResult.error) setError(playlistResult.error.message);
    if (tracksResult.error) setError(tracksResult.error.message);

    if (!playlistResult.data) {
      setNotFound(true);
      setPlaylist(null);
      setEntries([]);
      setLoading(false);
      return;
    }

    const record = playlistResult.data as Playlist;
    setPlaylist(record);
    setNameDraft(record.name);

    const rows = (tracksResult.data ?? []) as PlaylistTrackRow[];
    const baseTracks: Track[] = rows.map((row) => ({
      id: row.track_id,
      provider: row.provider,
      title: row.title,
      artist: row.artist,
      thumbnail: row.thumbnail,
    }));

    const signedTracks = await withSignedAudio(baseTracks);

    setEntries(
      rows.map((row, index) => ({ row, track: signedTracks[index] })),
    );
    setLoading(false);
  }, [playlistId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, [load]);

  function playAll(startIndex = 0) {
    if (entries.length === 0) return;
    playTracks(
      entries.map((entry) => entry.track),
      startIndex,
    );
  }

  function shufflePlay() {
    if (entries.length === 0) return;
    const state = usePlayer.getState();
    if (!state.shuffle) state.toggleShuffle();
    state.playTracks(
      entries.map((entry) => entry.track),
      Math.floor(Math.random() * entries.length),
    );
  }

  async function saveName(event: React.FormEvent) {
    event.preventDefault();
    const name = nameDraft.trim();
    if (!playlist || !name || savingName) return;

    setSavingName(true);
    setError(null);

    const { error: renameError } = await getSupabase()
      .from("playlists")
      .update({ name })
      .eq("id", playlist.id);

    if (renameError) {
      setError(renameError.message);
    } else {
      setPlaylist({ ...playlist, name });
      setRenaming(false);
      push({ title: "Playlist renamed", description: name, tone: "success" });
    }
    setSavingName(false);
  }

  async function removeEntry(entry: Entry) {
    if (removingId) return;
    setRemovingId(entry.row.id);
    setError(null);

    const { error: removeError } = await getSupabase()
      .from("playlist_tracks")
      .delete()
      .eq("id", entry.row.id);

    if (removeError) {
      setError(removeError.message);
    } else {
      setEntries((current) =>
        current.filter((item) => item.row.id !== entry.row.id),
      );
      usePlayer.getState().removeFromQueue(entry.track);
      push({
        title: "Removed from playlist",
        description: entry.track.title,
        tone: "info",
      });
    }
    setRemovingId(null);
  }

  async function deletePlaylist() {
    if (!playlist) return;
    setDeleting(true);
    setError(null);

    const { error: deleteError } = await getSupabase()
      .from("playlists")
      .delete()
      .eq("id", playlist.id);

    if (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
      setPendingDelete(false);
      return;
    }

    router.push("/playlists");
    router.refresh();
    push({
      title: "Playlist deleted",
      description: `“${playlist.name}” is gone.`,
      tone: "info",
    });
  }

  if (loading) {
    return (
      <div>
        <div className="paper-card mb-8 flex flex-col gap-6 bg-paper-3 p-6 sm:flex-row sm:items-end">
          <div className="h-40 w-40 animate-pulse rounded-xl bg-ink/10" />
          <div className="flex-1 space-y-3">
            <div className="h-3 w-20 animate-pulse rounded bg-ink/10" />
            <div className="h-9 w-56 animate-pulse rounded bg-ink/10" />
            <div className="h-3 w-32 animate-pulse rounded bg-ink/10" />
          </div>
        </div>
        <TrackRowSkeleton count={6} />
      </div>
    );
  }

  if (notFound || !playlist) {
    return (
      <div className="pt-6">
        <EmptyState
          icon={ListMusic}
          title="Playlist not found"
          description="This playlist may have been deleted, or it belongs to another account."
          action={
            <Link href="/playlists" className="btn-accent">
              Back to playlists
            </Link>
          }
        />
      </div>
    );
  }

  const initial = (playlist.name[0] ?? "A").toUpperCase();

  return (
    <div>
      <Link
        href="/playlists"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft transition-colors hover:text-vermilion"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All playlists
      </Link>

      <motion.header
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="paper-card relative mb-8 overflow-hidden bg-paper-3 p-5 sm:p-7"
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="relative flex h-40 w-40 shrink-0 items-end overflow-hidden rounded-xl border-2 border-ink bg-ink p-3 text-paper shadow-[6px_6px_0_0_#15130f] sm:h-44 sm:w-44">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full border border-paper/20">
              <div className="absolute inset-[10%] rounded-full bg-[repeating-radial-gradient(circle_at_50%_50%,rgba(251,248,241,0.2)_0_1px,transparent_1px_5px)]" />
              <div className="absolute inset-[38%] rounded-full bg-vermilion" />
            </div>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-serif text-6xl text-paper/90">
              {initial}
            </span>
            <span className="label-mono relative text-paper/50">Side A</span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="label-mono text-vermilion">Playlist</p>

            {renaming ? (
              <form onSubmit={saveName} className="mt-2 flex items-center gap-2">
                <input
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={80}
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-ink bg-paper px-3 py-2 font-serif text-2xl text-ink outline-none"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  aria-label="Save playlist name"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink bg-vermilion text-paper"
                >
                  {savingName ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenaming(false);
                    setNameDraft(playlist.name);
                  }}
                  aria-label="Cancel rename"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink/40 hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>
            ) : (
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <h1 className="truncate font-serif text-4xl leading-tight tracking-tight text-ink sm:text-5xl">
                  {playlist.name}
                </h1>
                <button
                  type="button"
                  onClick={() => setRenaming(true)}
                  aria-label="Rename playlist"
                  className="shrink-0 rounded-full border border-ink/20 p-1.5 text-ink/40 transition-colors hover:border-ink hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}

            <p className="label-mono mt-2 text-ink-soft">
              {entries.length} track{entries.length === 1 ? "" : "s"} ·{" "}
              {new Date(playlist.created_at).toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => playAll(0)}
                disabled={entries.length === 0}
                className="btn-accent disabled:opacity-40"
              >
                <Play className="h-4 w-4 fill-current" />
                Play
              </button>
              <button
                type="button"
                onClick={shufflePlay}
                disabled={entries.length === 0}
                className="btn-outline disabled:opacity-40"
              >
                <Shuffle className="h-4 w-4" />
                Shuffle
              </button>
              <Link href="/" className="btn-outline">
                <Plus className="h-4 w-4" />
                Add tracks
              </Link>
              <button
                type="button"
                onClick={() => setPendingDelete(true)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3 py-2 text-xs font-medium text-ink-soft transition-colors hover:border-vermilion hover:text-vermilion"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {error ? (
        <div className="mb-6 rounded-xl border border-vermilion/50 bg-vermilion/10 px-4 py-3 text-sm text-ink">
          {error}
        </div>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="This playlist is empty"
          description="Find a track you love and use the playlist button to drop it in here."
          action={
            <Link href="/" className="btn-accent">
              Find tracks
            </Link>
          }
        />
      ) : (
        <div className="paper-card bg-paper-3 p-2 sm:p-3">
          <AnimatePresence initial={false}>
            {entries.map((entry, index) => (
              <motion.div
                key={entry.row.id}
                layout
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
              >
                <TrackRow
                  track={entry.track}
                  index={index}
                  onPlay={() => playAll(index)}
                  onRemove={() => void removeEntry(entry)}
                  removeLabel="Remove from playlist"
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete}
        title={`Delete “${playlist.name}”?`}
        description="The playlist and its track list will be permanently removed. Liked songs and uploads stay put."
        confirmLabel="Delete playlist"
        busy={deleting}
        onConfirm={() => void deletePlaylist()}
        onCancel={() => setPendingDelete(false)}
      />
    </div>
  );
}
