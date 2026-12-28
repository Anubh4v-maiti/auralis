"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Compass,
  Library,
  ListMusic,
  LogOut,
  UserRound,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { cn, initials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Discover", index: "01", icon: Compass },
  { href: "/library", label: "Library", index: "02", icon: Library },
  { href: "/playlists", label: "Playlists", index: "03", icon: ListMusic },
  { href: "/profile", label: "Profile", index: "04", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink/12 bg-paper px-5 py-6 md:flex">
      <Link href="/" className="group block">
        <span className="font-serif text-[2rem] leading-none tracking-tight text-ink">
          Auralis<span className="text-vermilion">.</span>
        </span>
        <span className="label-mono mt-2 block text-ink-soft">
          The listening room
        </span>
      </Link>

      {!user ? (
        <Link href="/login" className="btn-ink mt-6 w-full">
          Sign in
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      ) : null}

      <nav className="mt-7 flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, index, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                active
                  ? "bg-ink text-paper"
                  : "text-ink/65 hover:bg-paper-2 hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "font-mono text-[10px] tracking-widest",
                  active ? "text-paper/50" : "text-ink/30",
                )}
              >
                {index}
              </span>
              <Icon className="h-4 w-4" />
              <span className="text-sm font-medium">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        {user ? (
          <div className="paper-card p-3">
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl p-1 transition-colors hover:bg-paper-2"
            >
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-ink text-sm font-semibold text-paper ring-2 ring-vermilion">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials(profile?.username ?? user.email ?? "A")
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  {profile?.username ?? "Listener"}
                </span>
                <span className="block truncate text-[11px] text-ink-soft">
                  {user.email}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-ink/15 px-3 py-2 text-xs font-medium text-ink-soft transition-colors hover:border-vermilion hover:text-vermilion"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-ink bg-mustard p-4">
            <p className="font-serif text-lg leading-tight text-ink">
              Make it yours.
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink/70">
              Like tracks, build playlists, upload your own MP3s.
            </p>
            <Link href="/login" className="btn-ink mt-3 w-full py-2 text-xs">
              Create an account
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
