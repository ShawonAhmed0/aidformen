/**
 * Staff roles. Plain module: the proxy, the admin layout and the server
 * actions all read the same rules.
 *
 * - superadmin: role "admin" + profiles.can_manage_admins. Creates admin and
 *   editor accounts. Set only by a database operator.
 * - admin: the whole admin panel.
 * - editor: Media Center and Research posts, nothing else.
 */
export type StaffRole = "admin" | "editor";

export function isStaffRole(role: unknown): role is StaffRole {
  return role === "admin" || role === "editor";
}

/** Where an editor lands, and where any other admin address sends them. */
export const EDITOR_HOME = "/admin/archive";

/** Staff whose account has a temporary password are held here until it changes. */
export const STAFF_PASSWORD_PATH = "/admin/password";

// Default-deny: an editor may open these and nothing else under /admin, so a
// new admin page or export route is closed to editors without anyone
// remembering to close it.
const editorPaths = ["/admin/archive", "/admin/research", STAFF_PASSWORD_PATH];

export function editorMayOpen(pathname: string): boolean {
  return editorPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Set on accounts a superadmin creates; cleared when the person picks their own password. */
export const MUST_CHANGE_PASSWORD = "must_change_password";

export const STAFF_PASSWORD_MIN = 10;
