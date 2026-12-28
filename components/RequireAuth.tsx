import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Server-side route protection for private pages. Redirects to /login with a
 * return path when there is no valid session.
 *
 * (Also used instead of Next.js Proxy/Middleware on hosts whose runtime cannot
 * bundle middleware — protection is identical, it just runs per-page.)
 */
export default async function RequireAuth({
  next,
  children,
}: {
  next: string;
  children: ReactNode;
}) {
  // Without credentials, render the page so its setup notice can explain what
  // is missing instead of redirecting forever.
  if (!isSupabaseConfigured) return <>{children}</>;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return <>{children}</>;
}
