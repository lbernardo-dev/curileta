import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit.server';
import { SITE_URL } from '@/lib/site-identity';
import { sendNewsletterEmail } from '@/lib/newsletter/providers';
import { buildConfirmationEmail } from '@/lib/newsletter/templates';
import {
  createUnsubscribeToken,
  generateNewsletterToken,
  getNewsletterSettings,
  hashNewsletterToken,
} from '@/lib/newsletter/newsletter.server';
import { NEWSLETTER_CONSENT_VERSION, normalizeNewsletterEmail } from '@/lib/newsletter/types';

async function verifyTurnstileIfConfigured(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (typeof token !== 'string' || !token.trim()) return false;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token.trim() }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const rate = await consumeRateLimit({
    scope: 'newsletter:subscribe',
    identifier: getClientIpFromHeaders(request.headers),
    limit: 5,
    windowSeconds: 60,
    fallback: 'memory',
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes. Espera un minuto antes de volver a intentarlo.' },
      { status: 429, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 8_000) return NextResponse.json({ error: 'Solicitud demasiado grande.' }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 });
  }

  // Honeypot silent acceptance
  if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const locale: 'es' | 'en' = body.locale === 'en' ? 'en' : 'es';
  const email = normalizeNewsletterEmail(body.email);
  if (!email) {
    return NextResponse.json(
      { error: locale === 'en' ? 'Please enter a valid email address.' : 'Introduce un correo electrónico válido.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  if (body.adultConfirmed !== true || body.privacyAccepted !== true) {
    return NextResponse.json(
      {
        error: locale === 'en'
          ? 'Please confirm you are an adult and accept the privacy policy.'
          : 'Confirma que eres una persona adulta y acepta la política de privacidad.',
      },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  const turnstileOk = await verifyTurnstileIfConfigured(body.turnstileToken);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: locale === 'en' ? 'Anti spam check failed. Please try again.' : 'No se pudo verificar el control antispam. Inténtalo de nuevo.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  const { settings, available } = await getNewsletterSettings();
  if (!available) {
    return NextResponse.json(
      { error: locale === 'en' ? 'Newsletter is not ready yet.' : 'El boletín aún no está disponible.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  if (!settings.enabled) {
    return NextResponse.json(
      { error: locale === 'en' ? 'Subscriptions are currently paused.' : 'Las suscripciones están pausadas temporalmente.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  const supabase = createSupabaseAdminClient();
  const confirmToken = generateNewsletterToken();
  const confirmHash = hashNewsletterToken(confirmToken);
  const confirmExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const { data: existing } = await supabase
    .from('newsletter_subscribers')
    .select('id, status')
    .eq('email', email)
    .maybeSingle();

  let subscriberId: string;
  if (existing) {
    if (existing.status === 'confirmed') {
      // Avoid account/email enumeration while staying polite.
      return NextResponse.json({
        success: true,
        message: locale === 'en'
          ? 'If this email is eligible, you will receive a confirmation message shortly.'
          : 'Si este correo puede suscribirse, recibirás un mensaje de confirmación en breve.',
      }, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const { error: updateError } = await supabase
      .from('newsletter_subscribers')
      .update({
        locale,
        status: 'pending',
        adult_confirmed: true,
        consent_version: NEWSLETTER_CONSENT_VERSION,
        confirm_token_hash: confirmHash,
        confirm_expires_at: confirmExpiresAt,
        unsubscribed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    if (updateError) {
      return NextResponse.json({ error: 'No se pudo procesar la suscripción.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
    }
    subscriberId = existing.id;
  } else {
    const initialUnsubHash = hashNewsletterToken(generateNewsletterToken());
    const { data: inserted, error: insertError } = await supabase
      .from('newsletter_subscribers')
      .insert({
        email,
        locale,
        status: 'pending',
        adult_confirmed: true,
        consent_version: NEWSLETTER_CONSENT_VERSION,
        confirm_token_hash: confirmHash,
        confirm_expires_at: confirmExpiresAt,
        unsubscribe_token_hash: initialUnsubHash,
      })
      .select('id')
      .single();
    if (insertError || !inserted) {
      return NextResponse.json({ error: 'No se pudo procesar la suscripción.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
    }
    subscriberId = inserted.id;
  }

  const confirmUrl = `${SITE_URL}/api/newsletter/confirm?token=${encodeURIComponent(confirmToken)}&locale=${locale}`;
  const unsubscribeUrl = `${SITE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(createUnsubscribeToken(subscriberId))}&locale=${locale}`;
  const mail = buildConfirmationEmail({ locale, confirmUrl, unsubscribeUrl });

  const delivery = await sendNewsletterEmail({
    to: email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    senderName: settings.senderName,
    replyTo: settings.replyToEmail || undefined,
    unsubscribeUrl,
  }, settings.provider);

  if (!delivery.ok) {
    return NextResponse.json(
      {
        error: locale === 'en'
          ? 'Your request was saved, but the confirmation email could not be sent right now.'
          : 'Tu solicitud se registró, pero no se pudo enviar el correo de confirmación en este momento.',
      },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  return NextResponse.json({
    success: true,
    message: locale === 'en'
      ? 'Please check your inbox and click the confirmation link to activate your subscription.'
      : 'Revisa tu correo y pulsa el enlace de confirmación para activar la suscripción.',
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}
