"use client";

import { AlertTriangle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";

/**
 * Shown when the app runs without Supabase credentials so the failure mode is
 * obvious instead of a wall of 401s.
 */
export default function SetupNotice() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border-2 border-ink bg-mustard p-4 text-sm text-ink shadow-[4px_4px_0_0_#15130f]">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">Supabase is not configured yet</p>
        <p className="mt-1 text-ink/75">
          Copy <code className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-xs">.env.example</code>{" "}
          to <code className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-xs">.env.local</code>,
          fill in your project URL and anon key, run{" "}
          <code className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code>{" "}
          in the Supabase SQL editor, then restart the dev server.
        </p>
      </div>
    </div>
  );
}
