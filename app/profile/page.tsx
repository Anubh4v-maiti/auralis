import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProfileClient from "@/components/ProfileClient";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your Auralis profile, avatar and listening stats.",
};

// Reads the session cookie + live counts, so never cache it.
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  if (!configured) {
    return (
      <div>
        <PageHeader eyebrow="Profile" title="Your profile" />
        <SetupNotice />
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  const [profileResult, likedResult, playlistResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, avatar_url, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("liked_tracks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("playlists")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const fallbackName =
    (user.user_metadata?.username as string | undefined) ??
    user.email?.split("@")[0] ??
    "listener";

  const profile: Profile = (profileResult.data as Profile | null) ?? {
    id: user.id,
    username: fallbackName,
    avatar_url: null,
    created_at: user.created_at,
  };

  return (
    <ProfileClient
      profile={profile}
      email={user.email ?? ""}
      likedCount={likedResult.count ?? 0}
      playlistCount={playlistResult.count ?? 0}
    />
  );
}
