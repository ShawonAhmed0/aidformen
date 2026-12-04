import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Anonymous, cookie-free client for the public site's reads.
 *
 * The cookie-based client in ./server ties every render to the visitor's
 * request, so nothing it reads can be cached and shared — each page view went
 * all the way to the database in Seoul. Public pages show only what RLS lets
 * anyone read anyway, so they read through this one and the results are cached
 * across visitors (lib/content/cache.ts).
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
}
