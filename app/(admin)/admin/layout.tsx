import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'
import { getSiteSettings } from '@/lib/content/queries'
import { getAdminLocale } from '@/lib/i18n/admin-server'
import { isStaffRole } from '@/lib/auth/staff'
import { newSince } from '@/lib/types/members'

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect('/login')

    // Side by side: each is a round trip, and the admin shell waits on them all.
    // Sidebar branding comes from site_settings so renaming the organisation in
    // /admin/settings updates the admin chrome too. The new-member count runs
    // for everyone (RLS gives an editor 0) and is shown to admins only.
    const [{ data: profile }, settings, locale, { count: newMembers }] = await Promise.all([
        supabase
            .from('profiles')
            .select('full_name, avatar_url, role, can_manage_admins')
            .eq('id', user.id)
            .single(),
        getSiteSettings(),
        getAdminLocale(),
        // Rolling window, not a calendar month: what the header link promises.
        supabase
            .from('members')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', newSince().toISOString()),
    ])

    if (!profile || !isStaffRole(profile.role)) redirect('/')

    return (
        <AdminShell
            user={{
                full_name: profile.full_name,
                email: user.email,
                avatar_url: profile.avatar_url,
            }}
            orgName={settings?.organisation_name?.trim() || 'এইড ফর মেন'}
            role={profile.role}
            canManageAdmins={profile.can_manage_admins === true}
            newMembers={profile.role === 'admin' ? (newMembers ?? 0) : null}
            locale={locale}
        >
            {children}
        </AdminShell>
    )
}
