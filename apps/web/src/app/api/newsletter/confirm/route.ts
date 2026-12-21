import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { hashNewsletterToken } from '@/lib/newsletter/newsletter.server';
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
      .select('id, status, confirm_expires_at')
      .eq('confirm_token_hash', tokenHash)
      .maybeSingle();

    if (!subscriber) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=error`);
    }

    if (subscriber.confirm_expires_at && Date.parse(subscriber.confirm_expires_at) < Date.now()) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=caducado`);
    }

    await supabase
      .from('newsletter_subscribers')
      .update({
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
        confirm_token_hash: null,
        confirm_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscriber.id);

    return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=confirmado`);
  } catch {
    return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=error`);
  }
}
