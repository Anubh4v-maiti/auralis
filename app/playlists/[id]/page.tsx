import type { Metadata } from "next";
import AuthGuard from "@/components/AuthGuard";
import PlaylistDetailClient from "@/components/PlaylistDetailClient";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Playlist",
  description: "Listen to your Auralis playlist in order.",
};

export default async function PlaylistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <RequireAuth next={`/playlists/${id}`}>
      <AuthGuard>
        <PlaylistDetailClient playlistId={id} />
      </AuthGuard>
    </RequireAuth>
  );
}
