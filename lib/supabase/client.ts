import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isSupabaseConfigured,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "./config";

export { isSupabaseConfigured };

let browserClient: SupabaseClient | null = null;

/**
 * Lazily creates a single browser client. Creating it lazily (instead of at
 * module scope) keeps server rendering of client components safe.
 */
export function getSupabase(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient(
      SUPABASE_URL || "https://placeholder.supabase.co",
      SUPABASE_ANON_KEY || "placeholder-anon-key",
    );
  }
  return browserClient;
}
