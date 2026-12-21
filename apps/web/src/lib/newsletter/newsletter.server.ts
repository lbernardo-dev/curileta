import 'server-only';

import crypto from 'node:crypto';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/site-identity';
import { sendNewsletterEmail } from './providers';
import { buildCampaignEmail } from './templates';
import {
  DEFAULT_NEWSLETTER_SETTINGS,
  type NewsletterCampaign,
  type NewsletterCampaignKind,
  type NewsletterCampaignLocale,
  type NewsletterCampaignStatus,
  type NewsletterFrequency,
  type NewsletterProviderMode,
  type NewsletterResolvedProvider,
  type NewsletterSettings,
} from './types';

function getNewsletterSecret(): string {
  return process.env.ADMIN_GATE_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
}

export function generateNewsletterToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashNewsletterToken(token: string): string {
  return crypto.createHash('sha256').update(`${getNewsletterSecret()}:${token}`).digest('hex');
}

export function createUnsubscribeToken(subscriberId: string): string {
  const sig = crypto.createHmac('sha256', getNewsletterSecret()).update(`unsub:${subscriberId}`).digest('base64url');
  return `${subscriberId}.${sig}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [subscriberId, providedSig] = parts;
  if (!/^[0-9a-f-]{36}$/i.test(subscriberId) || !providedSig) return null;
  const expectedSig = crypto.createHmac('sha256', getNewsletterSecret()).update(`unsub:${subscriberId}`).digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return subscriberId;
}

export async function getNewsletterSettings(): Promise<{ settings: NewsletterSettings; available: boolean }> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('newsletter_settings')
      .select('enabled, provider, frequency, sender_name, reply_to_email, footer_note_es, footer_note_en')
      .eq('setting_key', 'default')
      .maybeSingle();

    if (error) return { settings: DEFAULT_NEWSLETTER_SETTINGS, available: false };
    if (!data) return { settings: DEFAULT_NEWSLETTER_SETTINGS, available: true };

    const provider: NewsletterProviderMode =
      data.provider === 'resend' || data.provider === 'brevo' ? data.provider : 'auto';
    const frequency: NewsletterFrequency =
      data.frequency === 'biweekly' || data.frequency === 'eventual' ? data.frequency : 'weekly';

    return {
      available: true,
      settings: {
        enabled: Boolean(data.enabled),
        provider,
        frequency,
        senderName: typeof data.sender_name === 'string' && data.sender_name.trim()
          ? data.sender_name.trim()
          : DEFAULT_NEWSLETTER_SETTINGS.senderName,
        replyToEmail: typeof data.reply_to_email === 'string' ? data.reply_to_email.trim() : '',
        footerNoteEs: typeof data.footer_note_es === 'string' && data.footer_note_es.trim()
          ? data.footer_note_es.trim()
          : DEFAULT_NEWSLETTER_SETTINGS.footerNoteEs,
        footerNoteEn: typeof data.footer_note_en === 'string' && data.footer_note_en.trim()
          ? data.footer_note_en.trim()
          : DEFAULT_NEWSLETTER_SETTINGS.footerNoteEn,
      },
    };
  } catch {
    return { settings: DEFAULT_NEWSLETTER_SETTINGS, available: false };
  }
}

export function mapCampaignRow(row: Record<string, unknown>): NewsletterCampaign {
  return {
    id: String(row.id),
    kind: (row.kind as NewsletterCampaignKind) || 'story',
    locale: (row.locale as NewsletterCampaignLocale) || 'es',
    subjectEs: String(row.subject_es || ''),
    subjectEn: String(row.subject_en || ''),
    preheaderEs: String(row.preheader_es || ''),
    preheaderEn: String(row.preheader_en || ''),
    titleEs: String(row.title_es || ''),
    titleEn: String(row.title_en || ''),
    bodyEs: String(row.body_es || ''),
    bodyEn: String(row.body_en || ''),
    ctaLabelEs: String(row.cta_label_es || ''),
    ctaLabelEn: String(row.cta_label_en || ''),
    ctaUrl: String(row.cta_url || ''),
    imageUrl: String(row.image_url || ''),
    status: (row.status as NewsletterCampaignStatus) || 'draft',
    scheduledAt: typeof row.scheduled_at === 'string' ? row.scheduled_at : null,
    sentAt: typeof row.sent_at === 'string' ? row.sent_at : null,
    sentCount: Number(row.sent_count || 0),
    failedCount: Number(row.failed_count || 0),
    lastError: typeof row.last_error === 'string' ? row.last_error : null,
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

export async function dispatchNewsletterCampaign(campaignId: string): Promise<{
  ok: boolean;
  sentCount: number;
  failedCount: number;
  error?: string;
  failoverNote?: string;
}> {
  const supabase = createSupabaseAdminClient();
  const [{ settings }, { data: campaignRow, error: campaignError }] = await Promise.all([
    getNewsletterSettings(),
    supabase.from('newsletter_campaigns').select('*').eq('id', campaignId).maybeSingle(),
  ]);

  if (campaignError || !campaignRow) {
    return { ok: false, sentCount: 0, failedCount: 0, error: 'Campaña no encontrada.' };
  }

  const campaign = mapCampaignRow(campaignRow as Record<string, unknown>);
  if (campaign.status === 'sent' || campaign.status === 'sending') {
    return { ok: false, sentCount: campaign.sentCount, failedCount: campaign.failedCount, error: 'Esta campaña ya está en envío o fue enviada.' };
  }

  await supabase.from('newsletter_campaigns').update({
    status: 'sending',
    last_error: null,
    updated_at: new Date().toISOString(),
  }).eq('id', campaign.id);

  let subscribersQuery = supabase
    .from('newsletter_subscribers')
    .select('id, email, locale')
    .eq('status', 'confirmed');
  if (campaign.locale === 'es' || campaign.locale === 'en') {
    subscribersQuery = subscribersQuery.eq('locale', campaign.locale);
  }
  const { data: subscribers, error: subError } = await subscribersQuery.limit(1000);
  if (subError) {
    await supabase.from('newsletter_campaigns').update({
      status: 'failed',
      last_error: subError.message,
      updated_at: new Date().toISOString(),
    }).eq('id', campaign.id);
    return { ok: false, sentCount: 0, failedCount: 0, error: subError.message };
  }

  let sentCount = 0;
  let failedCount = 0;
  let lastError: string | null = null;
  let preferredOverride: NewsletterResolvedProvider | null = null;
  let failoverNote: string | undefined;

  for (const subscriber of subscribers || []) {
    const lang: 'es' | 'en' = subscriber.locale === 'en' ? 'en' : 'es';
    const unsubscribeToken = createUnsubscribeToken(subscriber.id);
    const unsubscribeUrl = `${SITE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}&locale=${lang}`;
    const subject = (lang === 'en' ? campaign.subjectEn : campaign.subjectEs) || campaign.subjectEs || campaign.subjectEn;
    const title = (lang === 'en' ? campaign.titleEn : campaign.titleEs) || campaign.titleEs || campaign.titleEn;
    const body = (lang === 'en' ? campaign.bodyEn : campaign.bodyEs) || campaign.bodyEs || campaign.bodyEn;
    const preheader = (lang === 'en' ? campaign.preheaderEn : campaign.preheaderEs) || '';
    const ctaLabel = (lang === 'en' ? campaign.ctaLabelEn : campaign.ctaLabelEs) || '';
    const footerNote = lang === 'en' ? settings.footerNoteEn : settings.footerNoteEs;

    const emailPayload = buildCampaignEmail({
      locale: lang,
      kind: campaign.kind,
      subject,
      preheader,
      title,
      body,
      ctaLabel,
      ctaUrl: campaign.ctaUrl,
      imageUrl: campaign.imageUrl,
      footerNote,
      unsubscribeUrl,
    });

    const result = await sendNewsletterEmail({
      to: subscriber.email,
      subject: emailPayload.subject,
      html: emailPayload.html,
      text: emailPayload.text,
      senderName: settings.senderName,
      replyTo: settings.replyToEmail || undefined,
      unsubscribeUrl,
    }, settings.provider, { preferredOverride });

    if (result.ok) {
      sentCount += 1;
      // Sticky in-batch failover: switch the rest of the batch straight to the healthy backup provider.
      if (result.failoverFrom && result.provider) {
        preferredOverride = result.provider;
        failoverNote = `Se conmutó automáticamente de ${result.failoverFrom} a ${result.provider} durante el envío.`;
      }
    } else {
      failedCount += 1;
      lastError = result.error || 'Error enviando correo.';
    }
  }

  const finalStatus: NewsletterCampaignStatus = failedCount > 0 && sentCount === 0 && (subscribers?.length || 0) > 0
    ? 'failed'
    : 'sent';

  await supabase.from('newsletter_campaigns').update({
    status: finalStatus,
    sent_at: new Date().toISOString(),
    sent_count: sentCount,
    failed_count: failedCount,
    last_error: lastError,
    updated_at: new Date().toISOString(),
  }).eq('id', campaign.id);

  return {
    ok: finalStatus === 'sent',
    sentCount,
    failedCount,
    error: lastError || undefined,
    failoverNote,
  };
}
