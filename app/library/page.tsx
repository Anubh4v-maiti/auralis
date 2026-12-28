import type { Metadata } from "next";
import AuthGuard from "@/components/AuthGuard";
import LibraryClient from "@/components/LibraryClient";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Library",
  description: "Your liked songs and private uploads.",
};

export default function LibraryPage() {
  return (
    <RequireAuth next="/library">
      <AuthGuard>
        <LibraryClient />
      </AuthGuard>
    </RequireAuth>
  );
}
