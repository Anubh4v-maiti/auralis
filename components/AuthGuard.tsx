"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "./AuthProvider";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, configured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && configured && !user) {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, configured, user, pathname, router]);

  if (!configured) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink bg-paper-3 p-10 text-center shadow-[6px_6px_0_0_#15130f]">
        <ShieldAlert className="h-10 w-10 text-vermilion" />
        <h1 className="font-serif text-2xl">Connect Supabase to continue</h1>
        <p className="max-w-md text-sm text-ink-soft">
          Auralis needs a Supabase project for accounts, playlists and uploads.
          Add your keys to <code className="font-mono text-xs">.env.local</code>{" "}
          and reload the page.
        </p>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-ink-soft">
        <Loader2 className="h-7 w-7 animate-spin text-vermilion" />
        <p className="label-mono">Checking your session…</p>
      </div>
    );
  }

  return <>{children}</>;
}
