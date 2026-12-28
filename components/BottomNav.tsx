"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Library, ListMusic, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/library", label: "Library", icon: Library },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Floating mobile dock. Sits directly above the fixed player bar
 * (84px tall + device safe area).
 */
export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 px-3 md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-around rounded-2xl border border-ink bg-ink px-2 py-1.5 text-paper shadow-[0_14px_40px_-14px_rgba(21,19,15,0.8)]">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[9px] font-medium uppercase tracking-wide transition-colors",
                active ? "text-paper" : "text-paper/45 hover:text-paper/80",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-10 items-center justify-center rounded-xl transition-colors",
                  active ? "bg-vermilion text-paper" : "text-inherit",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
