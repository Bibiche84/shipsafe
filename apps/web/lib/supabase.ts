// ============================================
// ShipSafe — Supabase Client Helpers
// ============================================

import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

// Browser client (for React components)
export function createSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Server client (for API routes — uses service role)
export function createSupabaseServer() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

// Get the current user's JWT access token (for API calls from client components)
export async function getAccessToken(): Promise<string | null> {
  const supabase = createSupabaseBrowser();
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}
