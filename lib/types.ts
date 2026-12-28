export type TrackProvider = "youtube" | "upload";

export type RepeatMode = "off" | "all" | "one";

/** A playable item, normalised across YouTube and user uploads. */
export interface Track {
  id: string;
  provider: TrackProvider;
  title: string;
  artist: string;
  thumbnail: string | null;
  /**
   * Signed Supabase Storage URL. Only present for `provider === "upload"`;
   * it is resolved lazily because the bucket is private.
   */
  audioUrl?: string | null;
}

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Playlist {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  track_count?: number;
}

export interface PlaylistTrackRow {
  id: string;
  playlist_id: string;
  provider: TrackProvider;
  track_id: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  position: number;
  added_at: string;
}

export interface LikedTrackRow {
  id: string;
  user_id: string;
  provider: TrackProvider;
  track_id: string;
  title: string;
  artist: string;
  thumbnail: string | null;
  created_at: string;
}

export interface UploadRow {
  id: string;
  user_id: string;
  file_path: string;
  title: string;
  created_at: string;
}

export interface SearchResponse {
  results: Track[];
  nextPageToken?: string | null;
  error?: string;
}
