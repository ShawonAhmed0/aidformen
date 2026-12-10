"use server";

import { revalidatePath } from "next/cache";

import {
  isAdminUserId,
  normalizeAdminEmail,
  validateAdminEmail,
} from "@/lib/auth/admin-access.mjs";
import { MUST_CHANGE_PASSWORD, STAFF_PASSWORD_MIN } from "@/lib/auth/staff";
import { requireAdminManager } from "@/lib/actions/shared";
import { createServiceClient } from "@/lib/supabase/admin";

/**
 * Superadmin only. Each action returns a code, not text, so a message on
 * screen follows the admin language switch. Database details stay in the
 * server log.
 */
export type StaffAccessError =
  | "unauthorized"
  | "required"
  | "invalid"
  | "name"
  | "password"
  | "role"
  | "exists"
  | "not_found"
  | "self"
  | "superadmin"
  | "no_service_key"
  | "failed";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; code: StaffAccessError };

export type StaffCandidate = {
  userId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: "member" | "admin" | "editor";
  isSuperadmin: boolean;
};

const grantable = new Set(["admin", "editor"]);
const settable = new Set(["admin", "editor", "member"]);

/**
 * A new admin or editor sign-in with a temporary password. The service key
 * only creates the sign-in; the role is set by admin_set_staff_role() with the
 * superadmin's session, so the database checks it. The temporary password
 * arrives in FormData, never as an argument the dev server would log.
 */
export async function createStaffAccount(formData: FormData): Promise<Result> {
  const auth = await requireAdminManager();
  if (!auth.ok) return { ok: false, code: "unauthorized" };

  const name = String(formData.get("full_name") ?? "").trim();
  if (name.length < 2 || name.length > 120) return { ok: false, code: "name" };

  const rawEmail = formData.get("email");
  const emailProblem = validateAdminEmail(rawEmail);
  if (emailProblem) return { ok: false, code: emailProblem };
  const email = normalizeAdminEmail(rawEmail);

  const password = formData.get("password");
  // 72: bcrypt ignores anything past it.
  if (typeof password !== "string" || password.length < STAFF_PASSWORD_MIN || password.length > 72) {
    return { ok: false, code: "password" };
  }

  const role = formData.get("role");
  if (typeof role !== "string" || !grantable.has(role)) return { ok: false, code: "role" };

  const service = createServiceClient();
  if (!service) return { ok: false, code: "no_service_key" };

  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, [MUST_CHANGE_PASSWORD]: true },
  });

  if (createError || !created.user) {
    if (createError?.code === "email_exists" || createError?.status === 422) {
      return { ok: false, code: "exists" };
    }
    console.error("[staff-access] create user failed", createError?.code ?? createError?.status);
    return { ok: false, code: "failed" };
  }

  const { data: outcome, error: roleError } = await auth.supabase.rpc("admin_set_staff_role", {
    p_user: created.user.id,
    p_role: role,
  });

  if (roleError || outcome !== "updated") {
    // A sign-in without its role would be an account nobody meant to exist.
    console.error("[staff-access] role step failed", roleError?.code ?? outcome);
    await service.auth.admin.deleteUser(created.user.id);
    return { ok: false, code: "failed" };
  }

  revalidatePath("/admin/access");
  return { ok: true };
}

/** Find an existing account (a member, say) by email before giving it a role. */
export async function reviewStaffCandidate(formData: FormData): Promise<Result<StaffCandidate>> {
  const auth = await requireAdminManager();
  if (!auth.ok) return { ok: false, code: "unauthorized" };

  const rawEmail = formData.get("email");
  const emailProblem = validateAdminEmail(rawEmail);
  if (emailProblem) return { ok: false, code: emailProblem };
  const email = normalizeAdminEmail(rawEmail);

  const { data, error } = await auth.supabase
    .rpc("lookup_staff_candidate", { target_email: email })
    .single();
  if (error || !data) {
    console.error("[staff-access] lookup failed", error?.code);
    return { ok: false, code: "failed" };
  }

  const row = data as {
    outcome: string;
    user_id: string | null;
    full_name: string | null;
    avatar_url: string | null;
    role: string | null;
    is_superadmin: boolean | null;
  };
  if (row.outcome === "not_found") return { ok: false, code: "not_found" };
  if (row.outcome !== "found" || !row.user_id) return { ok: false, code: "failed" };

  const role = row.role === "admin" || row.role === "editor" ? row.role : "member";
  return {
    ok: true,
    data: {
      userId: row.user_id,
      email,
      fullName: row.full_name,
      avatarUrl: row.avatar_url,
      role,
      isSuperadmin: row.is_superadmin === true,
    },
  };
}

/** Make someone an admin or editor, switch between the two, or take access away ("member"). */
export async function setStaffRole(formData: FormData): Promise<Result> {
  const auth = await requireAdminManager();
  if (!auth.ok) return { ok: false, code: "unauthorized" };

  const userId = formData.get("user_id");
  if (!isAdminUserId(userId)) return { ok: false, code: "not_found" };
  if (userId === auth.userId) return { ok: false, code: "self" };

  const role = formData.get("role");
  if (typeof role !== "string" || !settable.has(role)) return { ok: false, code: "role" };

  const { data, error } = await auth.supabase.rpc("admin_set_staff_role", {
    p_user: userId,
    p_role: role,
  });

  if (error) {
    if (error.code === "P0013") return { ok: false, code: "self" };
    // The caller already passed the superadmin check, so a refusal here is
    // the target being a superadmin.
    if (error.code === "42501") return { ok: false, code: "superadmin" };
    console.error("[staff-access] set role failed", error.code);
    return { ok: false, code: "failed" };
  }
  if (data === "not_found") return { ok: false, code: "not_found" };

  revalidatePath("/admin/access");
  return { ok: true };
}
