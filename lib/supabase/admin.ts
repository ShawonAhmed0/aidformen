import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase with the service key, which bypasses row level security. Used for
 * two things only: creating (and, if the role step fails, deleting) a staff
 * sign-in through the Auth admin API, which the anon key cannot do — roles
 * are still set through admin_set_staff_role() with the superadmin's own
 * session — and the join form's rate-limited "is this number taken?" lookup
 * (member_phone_taken, which no other role may call).
 *
 * null when SUPABASE_SERVICE_ROLE_KEY is not configured.
 */
export function createServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
