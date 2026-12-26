import { createBrowserClient } from "@supabase/ssr";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

import { MEMBER_SESSION } from "./session";

/** The staff login: everything under /admin. Member features use createMemberClient. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

let memberClient: SupabaseClient | undefined;

/** The member login: joining, the account pages, comments, password recovery. */
export function createMemberClient(): SupabaseClient {
  const create = () =>
    createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookieOptions: MEMBER_SESSION,
      // The library hands out one shared client whatever the options, and
      // that one is the staff login; this keeps its own.
      isSingleton: false,
    });
  if (typeof window === "undefined") return create();
  return (memberClient ??= create());
}

/**
 * Checks a password without storing anything: the login page has to know whose
 * account it is before it can tell which of the two logins to fill.
 */
export function createSignInClient(): SupabaseClient {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "afm-sign-in" },
  });
}
