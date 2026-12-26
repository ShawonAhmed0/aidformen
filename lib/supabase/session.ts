/**
 * Members sign in under their own cookie; staff keep Supabase's default one.
 *
 * With a single cookie a browser held one login at a time: signing in or
 * registering as a member threw the admin out of /admin, and an admin on the
 * membership page was taken for a member. Two names, two independent logins.
 */
export const MEMBER_SESSION = { name: "afm-member-auth" };
