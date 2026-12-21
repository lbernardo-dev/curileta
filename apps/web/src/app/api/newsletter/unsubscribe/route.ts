import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { hashNewsletterToken, verifyUnsubscribeToken } from '@/lib/newsletter/newsletter.server';
import { SITE_URL } from '@/lib/site-identity';

async function performUnsubscribe(token: string): Promise<boolean> {
  if (!token || token.length > 300) return false;
  const supabase = createSupabaseAdminClient();

  const verifiedId = verifyUnsubscribeToken(token);
  if (verifiedId) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .update({
        status: 'unsubscribed',
        unsubscribed_at: new Date().toISOString(),
        confirm_token_hash: null,
        confirm_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', verifiedId);
    return !error;
  }

  // Fallback for legacy hashed tokens
  const tokenHash = hashNewsletterToken(token);
  const { data } = await supabase
    .from('newsletter_subscribers')
    .select('id')
    .eq('unsubscribe_token_hash', tokenHash)
    .maybeSingle();
  if (!data) return false;

  const { error } = await supabase
    .from('newsletter_subscribers')
    .update({
      status: 'unsubscribed',
      unsubscribed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', data.id);
  return !error;
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const locale = request.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'es';
  const ok = await performUnsubscribe(token);
  return NextResponse.redirect(`${SITE_URL}/${locale}/boletin?estado=${ok ? 'baja' : 'error'}`);
}

// RFC 8058 One-Click Unsubscribe POST
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const ok = await performUnsubscribe(token);
  return NextResponse.json(
    { success: ok },
    { status: ok ? 200 : 400, headers: { 'Cache-Control': 'private, no-store' } },
  );
}
