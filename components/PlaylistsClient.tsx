"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ListMusic,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Playlist } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";
import { useToast } from "./Toast";
import ConfirmDialog from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import PageHeader from "./PageHeader";
import { Skeleton } from "./Skeleton";

type PlaylistRow = Playlist & {
  playlist_tracks?: Array<{ count: number }>;
};

const COVERS = [
  { bg: "bg-ink", fg: "text-paper", chip: "bg-vermilion text-paper" },
  { bg: "bg-cobalt", fg: "text-paper", chip: "bg-mustard text-ink" },
  { bg: "bg-vermilion", fg: "text-paper", chip: "bg-paper text-ink" },
  { bg: "bg-mustard", fg: "text-ink", chip: "bg-cobalt text-paper" },
];

function coverFor(id: string) {
  const code = id.charCodeAt(id.length - 1) || 0;
  return COVERS[code % COVERS.length];
}

export default function PlaylistsClient() {
  const { user } = useAuth();
  const { push } = useToast();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Playlist | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;

    const { data, error: loadError } = await getSupabase()
      .from("playlists")
      .select("id, user_id, name, created_at, playlist_tracks(count)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (loadError) {
      setError(loadError.message);
      setPlaylists([]);
    } else {
      setError(null);
      const rows = (data ?? []) as PlaylistRow[];
      setPlaylists(
        rows.map((row) => ({
          id: row.id,
          user_id: row.user_id,
          name: row.name,
          created_at: row.created_at,
          track_count: row.playlist_tracks?.[0]?.count ?? 0,
        })),
      );
    }
    setLoading(false);
  }, [user]);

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

  async function createPlaylist(event: React.FormEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (!user || !name || creating) return;

    setCreating(true);
    setError(null);

    const { data, error: createError } = await getSupabase()
      .from("playlists")
      .insert({ user_id: user.id, name })
      .select("id, user_id, name, created_at")
      .single();

    if (createError || !data) {
      setError(createError?.message ?? "Could not create the playlist.");
    } else {
      setPlaylists((current) => [
        { ...(data as Playlist), track_count: 0 },
        ...current,
      ]);
      setNewName("");
      push({ title: "Playlist created", description: name, tone: "success" });
    }
    setCreating(false);
  }

  async function saveRename(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || saving) return;
    const name = editing.name.trim();
    if (!name) return;

    setSaving(true);
    setError(null);

    const { error: renameError } = await getSupabase()
      .from("playlists")
      .update({ name })
      .eq("id", editing.id);

    if (renameError) {
      setError(renameError.message);
    } else {
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === editing.id ? { ...playlist, name } : playlist,
        ),
      );
      setEditing(null);
      push({ title: "Playlist renamed", description: name, tone: "success" });
    }
    setSaving(false);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError(null);

    const { error: deleteError } = await getSupabase()
      .from("playlists")
      .delete()
      .eq("id", pendingDelete.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setPlaylists((current) =>
        current.filter((playlist) => playlist.id !== pendingDelete.id),
      );
      push({
        title: "Playlist deleted",
        description: `“${pendingDelete.name}” is gone.`,
        tone: "info",
      });
    }

    setDeleting(false);
    setPendingDelete(null);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Playlists"
        title="Sets for every mood."
        description="Group tracks into playlists, rename them whenever inspiration strikes, and play them back in order."
      />

      <form
        onSubmit={createPlaylist}
        className="paper-card mb-8 flex flex-col gap-2 bg-paper-3 p-2.5 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5 px-2">
          <ListMusic className="h-4 w-4 shrink-0 text-ink/35" />
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            maxLength={80}
            placeholder="Name a new playlist…"
            aria-label="New playlist name"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink outline-none placeholder:text-ink/35"
          />
        </div>
        <button
          type="submit"
          disabled={!newName.trim() || creating}
          className="btn-accent rounded-xl disabled:opacity-40"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Create playlist
        </button>
      </form>

      {error ? (
        <div className="mb-6 rounded-xl border border-vermilion/50 bg-vermilion/10 px-4 py-3 text-sm text-ink">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="paper-card bg-paper-3 p-4">
              <Skeleton className="aspect-[4/3] w-full rounded-xl" />
              <Skeleton className="mt-4 h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="No playlists yet"
          description="Create your first playlist above, then add tracks from search or your library."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false}>
            {playlists.map((playlist, index) => {
              const cover = coverFor(playlist.id);
              return (
                <motion.div
                  key={playlist.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
                  className="paper-card group relative bg-paper-3 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-[6px_6px_0_0_#15130f]"
                >
                  <Link href={`/playlists/${playlist.id}`} className="block">
                    <div
                      className={`relative flex aspect-[4/3] items-end overflow-hidden rounded-xl border border-ink/20 p-4 ${cover.bg} ${cover.fg}`}
                    >
                      <span className="absolute right-3 top-2 font-serif text-[5.5rem] leading-none opacity-25">
                        {(playlist.name[0] ?? "A").toUpperCase()}
                      </span>
                      <div className="relative">
                        <span className="label-mono opacity-60">Playlist</span>
                        <span className="mt-1 block font-serif text-2xl leading-none">
                          {(playlist.name[0] ?? "A").toUpperCase()}
                          {playlist.name.slice(1, 12)}
                        </span>
                      </div>
                      <span
                        className={`absolute bottom-3 right-3 rounded-full border border-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${cover.chip}`}
                      >
                        {playlist.track_count ?? 0} tracks
                      </span>
                    </div>

                    <div className="mt-4 px-1">
                      {editing?.id === playlist.id ? null : (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate font-serif text-xl leading-tight text-ink">
                              {playlist.name}
                            </h3>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-ink/30 transition-colors group-hover:text-vermilion" />
                          </div>
                          <p className="label-mono mt-1.5 text-ink-soft">
                            {new Date(playlist.created_at).toLocaleDateString(
                              undefined,
                              { month: "short", day: "numeric", year: "numeric" },
                            )}
                          </p>
                        </>
                      )}
                    </div>
                  </Link>

                  <div className="absolute right-6 top-6 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({ id: playlist.id, name: playlist.name })
                      }
                      aria-label={`Rename ${playlist.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink bg-paper-3 text-ink/70 transition-colors hover:text-vermilion"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(playlist)}
                      aria-label={`Delete ${playlist.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink bg-paper-3 text-ink/70 transition-colors hover:text-vermilion"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {editing?.id === playlist.id ? (
                    <form
                      onSubmit={saveRename}
                      className="mt-3 flex items-center gap-1.5"
                    >
                      <input
                        value={editing.name}
                        onChange={(event) =>
                          setEditing({ ...editing, name: event.target.value })
                        }
                        maxLength={80}
                        autoFocus
                        className="min-w-0 flex-1 rounded-lg border border-ink bg-paper px-3 py-2 text-sm text-ink outline-none"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        aria-label="Save name"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink bg-vermilion text-paper"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        aria-label="Cancel rename"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink/40 hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  ) : null}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete “${pendingDelete?.name ?? "playlist"}”?`}
        description="The playlist and its track list will be removed. Your liked songs and uploads are untouched."
        confirmLabel="Delete playlist"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
