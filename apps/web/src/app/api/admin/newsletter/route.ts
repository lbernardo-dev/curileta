import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/site-identity';
import {
  getNewsletterProviderAvailability,
  resolveActiveProvider,
  sendNewsletterEmail,
} from '@/lib/newsletter/providers';
import { buildCampaignEmail, buildWelcomeEmail } from '@/lib/newsletter/templates';
import {
  createUnsubscribeToken,
  dispatchNewsletterCampaign,
  getNewsletterSettings,
  mapCampaignRow,
} from '@/lib/newsletter/newsletter.server';
import {
  normalizeNewsletterEmail,
  type NewsletterCampaignKind,
  type NewsletterCampaignLocale,
  type NewsletterFrequency,
  type NewsletterProviderMode,
} from '@/lib/newsletter/types';

function safeHttpsOrEmpty(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export async function GET() {
  await requireAdmin(['owner', 'admin']);
  const { settings, available } = await getNewsletterSettings();
  const availability = getNewsletterProviderAvailability();
  const activeProvider = resolveActiveProvider(settings.provider);

  if (!available) {
    return NextResponse.json({
      available: false,
      settings,
      availability,
      activeProvider,
      counts: { confirmed: 0, pending: 0, unsubscribed: 0 },
      subscribers: [],
      campaigns: [],
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const supabase = createSupabaseAdminClient();
  const [subscribersRes, campaignsRes] = await Promise.all([
    supabase
      .from('newsletter_subscribers')
      .select('id, email, locale, status, adult_confirmed, consent_version, confirmed_at, unsubscribed_at, created_at')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('newsletter_campaigns')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  const subscribers = subscribersRes.data || [];
  const counts = {
    confirmed: subscribers.filter((s) => s.status === 'confirmed').length,
    pending: subscribers.filter((s) => s.status === 'pending').length,
    unsubscribed: subscribers.filter((s) => s.status === 'unsubscribed').length,
  };

  return NextResponse.json({
    available: true,
    settings,
    availability,
    activeProvider,
    counts,
    subscribers,
    campaigns: (campaignsRes.data || []).map((row) => mapCampaignRow(row as Record<string, unknown>)),
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PUT(request: Request) {
  const identity = await requireAdmin(['owner', 'admin']);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 });
  }

  const provider: NewsletterProviderMode =
    body.provider === 'resend' || body.provider === 'brevo' ? body.provider : 'auto';
  const frequency: NewsletterFrequency =
    body.frequency === 'biweekly' || body.frequency === 'eventual' ? body.frequency : 'weekly';
  const replyTo = body.replyToEmail ? normalizeNewsletterEmail(body.replyToEmail) || '' : '';

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('newsletter_settings').upsert({
    setting_key: 'default',
    enabled: Boolean(body.enabled),
    provider,
    frequency,
    sender_name: typeof body.senderName === 'string' && body.senderName.trim() ? body.senderName.trim().slice(0, 100) : 'Las Aventuras de Curileta',
    reply_to_email: replyTo,
    footer_note_es: typeof body.footerNoteEs === 'string' ? body.footerNoteEs.trim().slice(0, 500) : '',
    footer_note_en: typeof body.footerNoteEn === 'string' ? body.footerNoteEn.trim().slice(0, 500) : '',
    updated_by: identity.userId,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'setting_key' });

  if (error) {
    return NextResponse.json({ error: 'Aplica la migración 20261221020000_newsletter_system.sql en Supabase.' }, { status: 503 });
  }

  await supabase.from('admin_audit_log').insert({
    actor_user_id: identity.userId,
    action: 'update',
    resource_type: 'newsletter_settings',
    resource_id: 'default',
  });

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  const identity = await requireAdmin(['owner', 'admin']);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 });
  }

  const action = String(body.action || '');
  const supabase = createSupabaseAdminClient();

  if (action === 'save_campaign') {
    const kind: NewsletterCampaignKind =
      body.kind === 'letter' || body.kind === 'postcard' || body.kind === 'update' ? body.kind : 'story';
    const locale: NewsletterCampaignLocale =
      body.locale === 'en' || body.locale === 'both' ? body.locale : 'es';
    const scheduledRaw = typeof body.scheduledAt === 'string' && body.scheduledAt.trim() ? body.scheduledAt.trim() : null;
    const scheduledAt = scheduledRaw && Number.isFinite(Date.parse(scheduledRaw)) ? new Date(scheduledRaw).toISOString() : null;

    const payload = {
      kind,
      locale,
      subject_es: String(body.subjectEs || '').trim().slice(0, 180),
      subject_en: String(body.subjectEn || '').trim().slice(0, 180),
      preheader_es: String(body.preheaderEs || '').trim().slice(0, 220),
      preheader_en: String(body.preheaderEn || '').trim().slice(0, 220),
      title_es: String(body.titleEs || '').trim().slice(0, 180),
      title_en: String(body.titleEn || '').trim().slice(0, 180),
      body_es: String(body.bodyEs || '').trim().slice(0, 12000),
      body_en: String(body.bodyEn || '').trim().slice(0, 12000),
      cta_label_es: String(body.ctaLabelEs || '').trim().slice(0, 80),
      cta_label_en: String(body.ctaLabelEn || '').trim().slice(0, 80),
      cta_url: safeHttpsOrEmpty(body.ctaUrl),
      image_url: safeHttpsOrEmpty(body.imageUrl),
      status: scheduledAt ? 'scheduled' : 'draft',
      scheduled_at: scheduledAt,
      updated_at: new Date().toISOString(),
    };

    if (!payload.subject_es && !payload.subject_en) {
      return NextResponse.json({ error: 'Escribe al menos un asunto (ES o EN).' }, { status: 400 });
    }

    if (typeof body.id === 'string' && body.id.trim()) {
      const { error } = await supabase.from('newsletter_campaigns').update(payload).eq('id', body.id.trim());
      if (error) return NextResponse.json({ error: error.message }, { status: 503 });
      return NextResponse.json({ success: true, id: body.id.trim() });
    }

    const { data, error } = await supabase
      .from('newsletter_campaigns')
      .insert({ ...payload, created_by: identity.userId })
      .select('id')
      .single();
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo crear la campaña.' }, { status: 503 });
    return NextResponse.json({ success: true, id: data.id });
  }

  if (action === 'delete_campaign' && typeof body.id === 'string') {
    const { error } = await supabase.from('newsletter_campaigns').delete().eq('id', body.id).in('status', ['draft', 'scheduled', 'failed']);
    if (error) return NextResponse.json({ error: error.message }, { status: 503 });
    return NextResponse.json({ success: true });
  }

  if (action === 'send_welcome_test') {
    const testEmail = normalizeNewsletterEmail(body.testEmail);
    const lang: 'es' | 'en' = body.testLocale === 'en' ? 'en' : 'es';
    if (!testEmail) {
      return NextResponse.json({ error: 'Indica un correo de prueba válido.' }, { status: 400 });
    }
    const { settings } = await getNewsletterSettings();
    const mail = buildWelcomeEmail({
      locale: lang,
      footerNote: lang === 'en' ? settings.footerNoteEn : settings.footerNoteEs,
      unsubscribeUrl: `${SITE_URL}/${lang}/boletin?estado=baja`,
    });
    const result = await sendNewsletterEmail({
      to: testEmail,
      subject: `[PRUEBA] ${mail.subject}`,
      html: mail.html,
      text: mail.text,
      senderName: settings.senderName,
      replyTo: settings.replyToEmail || undefined,
    }, settings.provider);
    if (!result.ok) {
      return NextResponse.json({ error: result.error || 'No se pudo enviar la bienvenida de prueba.' }, { status: 503 });
    }
    return NextResponse.json({
      success: true,
      provider: result.provider,
      failoverFrom: result.failoverFrom || null,
    });
  }

  if (action === 'send_test') {
    const testEmail = normalizeNewsletterEmail(body.testEmail);
    const campaignId = typeof body.id === 'string' ? body.id : '';
    const lang: 'es' | 'en' = body.testLocale === 'en' ? 'en' : 'es';
    if (!testEmail || !campaignId) {
      return NextResponse.json({ error: 'Indica un correo de prueba y una campaña guardada.' }, { status: 400 });
    }
    const [{ settings }, { data: row }] = await Promise.all([
      getNewsletterSettings(),
      supabase.from('newsletter_campaigns').select('*').eq('id', campaignId).maybeSingle(),
    ]);
    if (!row) return NextResponse.json({ error: 'Campaña no encontrada.' }, { status: 404 });
    const campaign = mapCampaignRow(row as Record<string, unknown>);
    const mail = buildCampaignEmail({
      locale: lang,
      kind: campaign.kind,
      subject: `[PRUEBA] ${(lang === 'en' ? campaign.subjectEn : campaign.subjectEs) || campaign.subjectEs}`,
      preheader: lang === 'en' ? campaign.preheaderEn : campaign.preheaderEs,
      title: (lang === 'en' ? campaign.titleEn : campaign.titleEs) || campaign.titleEs,
      body: (lang === 'en' ? campaign.bodyEn : campaign.bodyEs) || campaign.bodyEs,
      ctaLabel: lang === 'en' ? campaign.ctaLabelEn : campaign.ctaLabelEs,
      ctaUrl: campaign.ctaUrl,
      imageUrl: campaign.imageUrl,
      footerNote: lang === 'en' ? settings.footerNoteEn : settings.footerNoteEs,
      unsubscribeUrl: `${SITE_URL}/${lang}/boletin?estado=baja`,
    });
    const result = await sendNewsletterEmail({
      to: testEmail,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      senderName: settings.senderName,
      replyTo: settings.replyToEmail || undefined,
    }, settings.provider);
    if (!result.ok) {
      return NextResponse.json({ error: result.error || 'No se pudo enviar la prueba.' }, { status: 503 });
    }
    return NextResponse.json({
      success: true,
      provider: result.provider,
      failoverFrom: result.failoverFrom || null,
    });
  }

  if (action === 'send_campaign' && typeof body.id === 'string') {
    const outcome = await dispatchNewsletterCampaign(body.id);
    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error || 'No se pudo completar el envío.', ...outcome }, { status: 503 });
    }
    await supabase.from('admin_audit_log').insert({
      actor_user_id: identity.userId,
      action: 'publish',
      resource_type: 'newsletter_campaign',
      resource_id: body.id,
    });
    return NextResponse.json({ success: true, ...outcome });
  }

  if (action === 'unsubscribe_subscriber' && typeof body.id === 'string') {
    await supabase.from('newsletter_subscribers').update({
      status: 'unsubscribed',
      unsubscribed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', body.id);
    return NextResponse.json({ success: true });
  }

  if (action === 'delete_subscriber' && typeof body.id === 'string') {
    await supabase.from('newsletter_subscribers').delete().eq('id', body.id);
    return NextResponse.json({ success: true });
  }

  // Keep unused import referenced? Nope, remove helper if unused
  void createUnsubscribeToken;
  return NextResponse.json({ error: 'Acción no reconocida.' }, { status: 400 });
}
