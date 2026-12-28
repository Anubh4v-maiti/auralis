"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { initials } from "@/lib/utils";

export default function MobileHeader() {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink/10 bg-paper/95 px-4 pb-2.5 pt-4 md:hidden">
      <Link href="/" className="flex items-baseline gap-2">
        <span className="font-serif text-2xl leading-none tracking-tight">
          Auralis<span className="text-vermilion">.</span>
        </span>
        <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-ink-soft">
          Listening room
        </span>
      </Link>

      {user ? (
        <Link
          href="/profile"
          aria-label="Your profile"
          className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-ink text-xs font-semibold text-paper ring-2 ring-vermilion"
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            initials(profile?.username ?? user.email ?? "A")
          )}
        </Link>
      ) : (
        <Link href="/login" className="btn-ink px-3.5 py-1.5 text-xs">
          Sign in
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </header>
  );
}
