import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'
import { getSiteSettings } from '@/lib/content/queries'
import { getAdminLocale } from '@/lib/i18n/admin-server'
import { isStaffRole } from '@/lib/auth/staff'

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect('/login')

    // Side by side: each is a round trip, and the admin shell waits on all three.
    // Sidebar branding comes from site_settings so renaming the organisation in
    // /admin/settings updates the admin chrome too.
    const [{ data: profile }, settings, locale] = await Promise.all([
        supabase
            .from('profiles')
            .select('full_name, avatar_url, role, can_manage_admins')
            .eq('id', user.id)
            .single(),
        getSiteSettings(),
        getAdminLocale(),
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
            locale={locale}
        >
            {children}
        </AdminShell>
    )
}
