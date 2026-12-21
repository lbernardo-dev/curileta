import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  createUnsubscribeToken,
  getNewsletterSettings,
  hashNewsletterToken,
} from '@/lib/newsletter/newsletter.server';
import { sendNewsletterEmail } from '@/lib/newsletter/providers';
import { buildWelcomeEmail } from '@/lib/newsletter/templates';
import { SITE_URL } from '@/lib/site-identity';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const locale = request.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'es';

  if (!token || token.length > 200) {
    return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=error`);
  }

  try {
    const supabase = createSupabaseAdminClient();
    const tokenHash = hashNewsletterToken(token);
    const { data: subscriber } = await supabase
      .from('newsletter_subscribers')
      .select('id, email, locale, status, confirm_expires_at')
      .eq('confirm_token_hash', tokenHash)
      .maybeSingle();

    if (!subscriber) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=error`);
    }

    if (subscriber.confirm_expires_at && Date.parse(subscriber.confirm_expires_at) < Date.now()) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=caducado`);
    }

    const now = new Date().toISOString();
    const { data: confirmed } = await supabase
      .from('newsletter_subscribers')
      .update({
        status: 'confirmed',
        confirmed_at: now,
        confirm_token_hash: null,
        confirm_expires_at: null,
        updated_at: now,
      })
      .eq('id', subscriber.id)
      .eq('status', 'pending')
      .select('id, email, locale')
      .maybeSingle();

    // Send the illustrated character welcome email once on the pending -> confirmed transition.
    if (confirmed) {
      try {
        const { settings } = await getNewsletterSettings();
        const lang: 'es' | 'en' = confirmed.locale === 'en' ? 'en' : 'es';
        const unsubscribeToken = createUnsubscribeToken(confirmed.id);
        const unsubscribeUrl = `${SITE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}&locale=${lang}`;
        const welcome = buildWelcomeEmail({
          locale: lang,
          footerNote: lang === 'en' ? settings.footerNoteEn : settings.footerNoteEs,
          unsubscribeUrl,
        });
        await sendNewsletterEmail({
          to: confirmed.email,
          subject: welcome.subject,
          html: welcome.html,
          text: welcome.text,
          senderName: settings.senderName,
          replyTo: settings.replyToEmail || undefined,
          unsubscribeUrl,
        }, settings.provider);
      } catch {
        // Non-blocking: subscription confirmation remains valid even if email delivery retries later.
      }
    }

    return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=confirmado`);
  } catch {
    return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=error`);
  }
}
