import { getSupabase } from "@/lib/supabase/client";
import type { Track } from "@/lib/types";

const SIGNED_URL_TTL_SECONDS = 60 * 60 * 6;

/**
 * The `user-uploads` bucket is private, so uploaded MP3s are played through
 * short-lived signed URLs. `playlist_tracks` / `liked_tracks` only store the
 * upload id, so we look the file paths up first.
 */
export async function withSignedAudio(tracks: Track[]): Promise<Track[]> {
  const uploadIds = tracks
    .filter((track) => track.provider === "upload")
    .map((track) => track.id);

  if (uploadIds.length === 0) return tracks;

  const supabase = getSupabase();

  const { data: rows, error: rowsError } = await supabase
    .from("uploads")
    .select("id, file_path")
    .in("id", uploadIds);

  if (rowsError || !rows || rows.length === 0) {
    return tracks;
  }

  const pathById = new Map<string, string>(
    (rows as Array<{ id: string; file_path: string }>).map((row) => [
      row.id,
      row.file_path,
    ]),
  );
  const paths = Array.from(pathById.values());

  const { data: signed, error: signedError } = await supabase.storage
    .from("user-uploads")
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signed) return tracks;

  const urlByPath = new Map<string, string>();
  signed.forEach((entry) => {
    if (entry.signedUrl && entry.path) {
      urlByPath.set(entry.path, entry.signedUrl);
    }
  });

  return tracks.map((track) => {
    if (track.provider !== "upload") return track;
    const path = pathById.get(track.id);
    const url = path ? urlByPath.get(path) : undefined;
    return { ...track, audioUrl: url ?? null };
  });
}
