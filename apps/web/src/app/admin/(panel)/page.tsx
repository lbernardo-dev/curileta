import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { getRequestTimestamp } from '@/lib/request-time.server';
import { cmsProvider } from '@/lib/cms';
import { resolveYouTubeChannelSettings } from '@/lib/youtube-channel-settings.server';
import { AdminDashboardClient } from './AdminDashboardClient';

export default async function AdminOverviewPage() {
  const identity = await requireAdmin();
  const canReadInbox = identity.role === 'owner' || identity.role === 'admin';
  const supabase = createSupabaseAdminClient();
  const now = getRequestTimestamp();
  const since = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  const today = new Date(now).toISOString().slice(0, 10);

  const [
    newSubmissions,
    weeklySubmissions,
    activeForms,
    todayActivity,
    publishedContent,
    draftContent,
    weeklyAdminChanges,
    baseSettings,
  ] = await Promise.all([
    supabase.from('contact_submissions').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('contact_submissions').select('id', { count: 'exact', head: true }).gte('created_at', since),
    supabase.from('contact_forms').select('id', { count: 'exact', head: true }).eq('enabled', true),
    supabase.from('analytics_daily').select('event_name, event_count').eq('day', today),
    supabase.from('managed_content_entries').select('id', { count: 'exact', head: true }).eq('is_deleted', false).eq('is_published', true),
    supabase.from('managed_content_entries').select('id', { count: 'exact', head: true }).eq('is_deleted', false).eq('is_published', false),
    supabase.from('admin_audit_log').select('id', { count: 'exact', head: true }).gte('created_at', since),
    cmsProvider.getSiteSettings('es'),
  ]);

  const ytSettings = await resolveYouTubeChannelSettings(baseSettings);
  const activeLeads = canReadInbox
    ? await supabase.from('contact_submissions').select('id', { count: 'exact', head: true }).not('lead_stage', 'is', null)
    : { count: 0 };
  const recent = canReadInbox
    ? await supabase.from('contact_submissions').select('id, name, email, category, status, created_at').order('created_at', { ascending: false }).limit(5)
    : { data: [] };

  const pageViewsToday = (todayActivity.data || [])
    .filter((row) => row.event_name === 'page_view')
    .reduce((total, row) => total + Number(row.event_count || 0), 0);

  const roleLabel = identity.role === 'owner' ? 'Propietario'
    : identity.role === 'admin' ? 'Administración'
      : identity.role === 'editor' ? 'Edición' : 'Análisis';

  return (
    <AdminDashboardClient
      canReadInbox={canReadInbox}
      roleLabel={roleLabel}
      stats={{
        newSubmissions: newSubmissions.count || 0,
        weeklySubmissions: weeklySubmissions.count || 0,
        activeLeads: activeLeads.count || 0,
        activeForms: activeForms.count || 0,
        publishedContent: publishedContent.count || 0,
        draftContent: draftContent.count || 0,
        weeklyAdminChanges: weeklyAdminChanges.count || 0,
        pageViewsToday,
      }}
      recentSubmissions={recent.data || []}
      youtubeLastSyncedAt={ytSettings.lastSyncedAt || ''}
      youtubeSummary={ytSettings.lastSyncSummary || ''}
    />
  );
}
