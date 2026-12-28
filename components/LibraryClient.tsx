"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Music2, Play, Shuffle, UploadCloud } from "lucide-react";
import type { LikedTrackRow, Track, UploadRow } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import { withSignedAudio } from "@/lib/supabase/storage";
import { trackKey } from "@/lib/utils";
import { usePlayer } from "@/store/player";
import { useAuth } from "./AuthProvider";
import { useLikes } from "./LikesProvider";
import { useToast } from "./Toast";
import ConfirmDialog from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import PageHeader from "./PageHeader";
import TrackRow from "./TrackRow";
import UploadButton from "./UploadButton";
import { TrackRowSkeleton } from "./Skeleton";

export default function LibraryClient() {
  const { user } = useAuth();
  const { likedKeys, loading: likesLoading } = useLikes();
  const { push } = useToast();
  const playTracks = usePlayer((state) => state.playTracks);
  const removeFromQueue = usePlayer((state) => state.removeFromQueue);

  const [liked, setLiked] = useState<Track[]>([]);
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [uploadTracks, setUploadTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Track | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const supabase = getSupabase();

    const [likedResult, uploadResult] = await Promise.all([
      supabase
        .from("liked_tracks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("uploads")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (likedResult.error) setError(likedResult.error.message);
    else if (uploadResult.error) setError(uploadResult.error.message);
    else setError(null);

    const likedRows = (likedResult.data ?? []) as LikedTrackRow[];
    const uploadRows = (uploadResult.data ?? []) as UploadRow[];

    const likedTracks: Track[] = likedRows.map((row) => ({
      id: row.track_id,
      provider: row.provider,
      title: row.title,
      artist: row.artist,
      thumbnail: row.thumbnail,
    }));

    const uploadedTracks: Track[] = uploadRows.map((row) => ({
      id: row.id,
      provider: "upload",
      title: row.title,
      artist: "You",
      thumbnail: null,
    }));

    const [signedLiked, signedUploads] = await Promise.all([
      withSignedAudio(likedTracks),
      withSignedAudio(uploadedTracks),
    ]);

    setLiked(signedLiked);
    setUploads(uploadRows);
    setUploadTracks(signedUploads);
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

  const visibleLiked = useMemo(
    () =>
      likesLoading
        ? liked
        : liked.filter((track) => likedKeys.has(trackKey(track))),
    [liked, likedKeys, likesLoading],
  );

  const uploadMeta = useMemo(() => {
    const map = new Map<string, UploadRow>();
    uploads.forEach((row) => map.set(row.id, row));
    return map;
  }, [uploads]);

  function playLiked(startIndex = 0) {
    if (visibleLiked.length === 0) return;
    playTracks(visibleLiked, startIndex);
  }

  function shuffleLiked() {
    if (visibleLiked.length === 0) return;
    const state = usePlayer.getState();
    if (!state.shuffle) state.toggleShuffle();
    state.playTracks(
      visibleLiked,
      Math.floor(Math.random() * visibleLiked.length),
    );
  }

  async function confirmDelete() {
    const track = pendingDelete;
    if (!track || !user) return;
    const row = uploadMeta.get(track.id);
    if (!row) return;

    setDeleting(true);
    const supabase = getSupabase();

    await supabase.storage.from("user-uploads").remove([row.file_path]);
    const { error: deleteError } = await supabase
      .from("uploads")
      .delete()
      .eq("id", row.id)
      .eq("user_id", user.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      await Promise.all([
        supabase
          .from("liked_tracks")
          .delete()
          .eq("user_id", user.id)
          .eq("provider", "upload")
          .eq("track_id", row.id),
        supabase
          .from("playlist_tracks")
          .delete()
          .eq("provider", "upload")
          .eq("track_id", row.id),
      ]);

      setUploads((current) => current.filter((item) => item.id !== row.id));
      setUploadTracks((current) =>
        current.filter((item) => item.id !== row.id),
      );
      setLiked((current) =>
        current.filter(
          (item) => !(item.provider === "upload" && item.id === row.id),
        ),
      );
      removeFromQueue(track);
      push({
        title: "Upload deleted",
        description: `“${row.title}” was removed from storage.`,
        tone: "info",
      });
    }

    setDeleting(false);
    setPendingDelete(null);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Your library"
        title="Everything you love."
        description="Liked tracks live here, and your private uploads are ready whenever you are."
        actions={<UploadButton onUploaded={load} />}
      />

      {error ? (
        <div className="mb-6 rounded-xl border border-vermilion/50 bg-vermilion/10 px-4 py-3 text-sm text-ink">
          {error}
        </div>
      ) : null}

      {/* Liked songs */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-vermilion text-paper shadow-[3px_3px_0_0_#15130f]">
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <div>
              <h2 className="font-serif text-2xl leading-none text-ink">
                Liked songs
              </h2>
              <p className="label-mono mt-1 text-ink-soft">
                {visibleLiked.length} track{visibleLiked.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          {visibleLiked.length > 0 ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={shuffleLiked} className="btn-outline">
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
              <button
                type="button"
                onClick={() => playLiked(0)}
                className="btn-accent"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play all
              </button>
            </div>
          ) : null}
        </div>

        {loading ? (
          <TrackRowSkeleton count={5} />
        ) : visibleLiked.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No liked songs yet"
            description="Tap the heart on any track and it will land here, ready for your next listening session."
            action={
              <Link href="/" className="btn-accent">
                Discover music
              </Link>
            }
          />
        ) : (
          <div className="paper-card bg-paper-3 p-2 sm:p-3">
            {visibleLiked.map((track, index) => (
              <TrackRow
                key={`${track.provider}-${track.id}`}
                track={track}
                index={index}
                onPlay={() => playLiked(index)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Uploads */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-cobalt text-paper shadow-[3px_3px_0_0_#15130f]">
              <UploadCloud className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-serif text-2xl leading-none text-ink">
                Your uploads
              </h2>
              <p className="label-mono mt-1 text-ink-soft">
                {uploadTracks.length} file{uploadTracks.length === 1 ? "" : "s"} · private
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <TrackRowSkeleton count={3} />
        ) : uploadTracks.length === 0 ? (
          <EmptyState
            icon={Music2}
            title="Your vault is empty"
            description="Upload MP3s, WAVs or M4As up to 50 MB each. They stream straight from your private Supabase bucket."
            action={<UploadButton onUploaded={load} />}
          />
        ) : (
          <div className="paper-card bg-paper-3 p-2 sm:p-3">
            {uploadTracks.map((track, index) => {
              const row = uploadMeta.get(track.id);
              const added = row
                ? new Date(row.created_at).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : undefined;
              return (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={index}
                  onPlay={() => playTracks(uploadTracks, index)}
                  subtitle={`You · Uploaded ${added ?? ""}`.trim()}
                  showProvider={false}
                  onRemove={() => setPendingDelete(track)}
                  removeLabel="Delete upload"
                />
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this upload?"
        description={`“${pendingDelete?.title ?? "This file"}” will be removed from storage and from your library. This can't be undone.`}
        confirmLabel="Delete file"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
