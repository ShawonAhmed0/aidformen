import { redirect } from "next/navigation";

/**
 * Research & Case Studies posts are edited on the one posts page now. Kept
 * so bookmarks still land on that section (and editors may open it:
 * editorPaths in lib/auth/staff.ts).
 */
export default function AdminResearchPage() {
    redirect("/admin/archive?section=research");
}
