import type { Metadata } from "next";
import AuthGuard from "@/components/AuthGuard";
import PlaylistsClient from "@/components/PlaylistsClient";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Playlists",
  description: "Create, rename and manage your Auralis playlists.",
};

export default function PlaylistsPage() {
  return (
    <RequireAuth next="/playlists">
      <AuthGuard>
        <PlaylistsClient />
      </AuthGuard>
    </RequireAuth>
  );
}
