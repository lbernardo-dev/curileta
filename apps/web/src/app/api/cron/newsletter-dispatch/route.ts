import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { dispatchNewsletterCampaign, getNewsletterSettings } from '@/lib/newsletter/newsletter.server';

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const auth = request.headers.get('authorization') || '';
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  }

  const { settings, available } = await getNewsletterSettings();
  if (!available || !settings.enabled) {
    return NextResponse.json({ skipped: true, reason: 'newsletter_disabled_or_unavailable' }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const nowIso = new Date().toISOString();
    const { data: dueCampaigns, error } = await supabase
      .from('newsletter_campaigns')
      .select('id')
      .eq('status', 'scheduled')
      .lte('scheduled_at', nowIso)
      .order('scheduled_at', { ascending: true })
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
    }

    const results = [];
    for (const row of dueCampaigns || []) {
      const outcome = await dispatchNewsletterCampaign(row.id);
      results.push({ id: row.id, ...outcome });
    }
    return NextResponse.json({ dispatched: results.length, results }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : 'Error ejecutando el envío programado.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
