"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Camera,
  Check,
  Heart,
  ListMusic,
  Loader2,
  LogOut,
  Mail,
  Pencil,
  Sparkles,
  X,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import { cn, formatCount, initials } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { useToast } from "./Toast";

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

function useCountUp(target: number) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 900;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

export default function ProfileClient({
  profile,
  email,
  likedCount,
  playlistCount,
}: {
  profile: Profile;
  email: string;
  likedCount: number;
  playlistCount: number;
}) {
  const router = useRouter();
  const { signOut, refreshProfile } = useAuth();
  const { push } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [username, setUsername] = useState(profile.username);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveName(event: React.FormEvent) {
    event.preventDefault();
    const clean = nameDraft.trim();
    if (savingName) return;
    if (clean.length < 3 || clean.length > 32) {
      setError("Username must be between 3 and 32 characters.");
      return;
    }

    setSavingName(true);
    setError(null);

    const { error: updateError } = await getSupabase()
      .from("profiles")
      .update({ username: clean })
      .eq("id", profile.id);

    if (updateError) {
      setError(
        updateError.code === "23505"
          ? "That username is already taken — try another."
          : updateError.message,
      );
    } else {
      setUsername(clean);
      setEditing(false);
      await refreshProfile();
      push({ title: "Username updated", description: clean, tone: "success" });
    }
    setSavingName(false);
  }

  async function handleAvatar(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file (PNG, JPG or WebP).");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Avatar must be smaller than 4 MB.");
      return;
    }

    setUploading(true);
    setError(null);

    const supabase = getSupabase();
    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${profile.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: publicUrl } = supabase.storage
      .from("avatars")
      .getPublicUrl(path);
    const nextUrl = `${publicUrl.publicUrl}?v=${Date.now()}`;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: nextUrl })
      .eq("id", profile.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setAvatarUrl(nextUrl);
      await refreshProfile();
      push({ title: "Avatar updated", tone: "success" });
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    router.push("/login");
    router.refresh();
  }

  const joined = new Date(profile.created_at).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const actions = likedCount + playlistCount;

  return (
    <div>
      <section className="paper-card relative overflow-hidden bg-paper-3 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Change avatar"
            className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-vermilion text-3xl font-semibold text-paper shadow-[5px_5px_0_0_#15130f]"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={username}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-serif text-4xl text-paper">
                {initials(username)}
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-ink/60 opacity-0 transition-opacity group-hover:opacity-100">
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-paper" />
              ) : (
                <Camera className="h-6 w-6 text-paper" />
              )}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(event) => void handleAvatar(event.target.files)}
          />

          <div className="min-w-0 flex-1">
            <p className="label-mono text-vermilion">Your profile</p>

            {editing ? (
              <form onSubmit={saveName} className="mt-2 flex items-center gap-2">
                <input
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={32}
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-ink bg-paper px-3 py-2 font-serif text-3xl text-ink outline-none"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  aria-label="Save username"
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
                    setEditing(false);
                    setNameDraft(username);
                  }}
                  aria-label="Cancel"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink/40 hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>
            ) : (
              <div className="mt-1 flex items-center gap-2">
                <h1 className="truncate font-serif text-4xl leading-tight tracking-tight text-ink">
                  {username}
                </h1>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label="Edit username"
                  className="shrink-0 rounded-full border border-ink/20 p-1.5 text-ink/40 transition-colors hover:border-ink hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}

            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-soft">
              <Mail className="h-3.5 w-3.5" />
              {email}
            </p>
            <p className="label-mono mt-1.5 flex items-center gap-1.5 text-ink-soft">
              <Sparkles className="h-3.5 w-3.5 text-vermilion" />
              Listening since {joined}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="btn-outline shrink-0 self-start disabled:opacity-60 sm:self-center"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            Log out
          </button>
        </div>
      </section>

      {error ? (
        <div className="mt-4 rounded-xl border border-vermilion/50 bg-vermilion/10 px-4 py-3 text-sm text-ink">
          {error}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Heart}
          label="Liked songs"
          value={likedCount}
          tone="bg-vermilion text-paper"
          caption={likedCount === 1 ? "one of your favourites" : "in your collection"}
          delay={0.05}
        />
        <StatCard
          icon={ListMusic}
          label="Playlists"
          value={playlistCount}
          tone="bg-cobalt text-paper"
          caption={playlistCount === 1 ? "one set built" : "sets built"}
          delay={0.12}
        />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.19 }}
          className="relative overflow-hidden rounded-2xl border-2 border-ink bg-mustard p-5 text-ink shadow-[4px_4px_0_0_#15130f]"
        >
          <span className="absolute -right-4 -top-6 font-serif text-[7rem] leading-none text-ink/10">
            A
          </span>
          <div className="relative flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/40">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="label-mono opacity-70">Vibe</p>
          </div>
          <p className="relative mt-4 font-serif text-4xl leading-none">
            {actions > 20
              ? "Certified curator"
              : actions > 0
                ? "Getting warmer"
                : "Fresh ears"}
          </p>
          <p className="relative mt-2 text-xs opacity-70">
            {actions} collection action{actions === 1 ? "" : "s"} so far
          </p>
        </motion.div>
      </div>

      <div className="mt-6 rounded-xl border border-ink/15 bg-paper-2 p-5 text-xs leading-relaxed text-ink-soft">
        Avatars are stored in the public{" "}
        <code className="font-mono text-ink">avatars</code> bucket; uploads stay
        in your private <code className="font-mono text-ink">user-uploads</code>{" "}
        bucket and are streamed with short-lived signed URLs.
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  caption,
  delay,
}: {
  icon: typeof Heart;
  label: string;
  value: number;
  tone: string;
  caption: string;
  delay: number;
}) {
  const animated = useCountUp(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={cn(
        "relative overflow-hidden rounded-2xl border-2 border-ink p-5 shadow-[4px_4px_0_0_#15130f]",
        tone,
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/15 bg-black/10">
          <Icon className="h-4 w-4" />
        </span>
        <p className="label-mono opacity-75">{label}</p>
      </div>
      <p className="mt-4 font-serif text-5xl leading-none tabular-nums">
        {formatCount(animated)}
      </p>
      <p className="mt-2 text-xs opacity-70">{caption}</p>
    </motion.div>
  );
}
