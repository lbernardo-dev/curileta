import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { revealAdminGateCode } from '@/lib/admin-gate.server';

export const runtime = 'nodejs';

const recoverBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRecoverRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = recoverBuckets.get(ip);
  if (!entry || entry.resetAt < now) {
    recoverBuckets.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 3) return false;
  entry.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
  if (!checkRecoverRateLimit(ip)) {
    return NextResponse.json(
      { ok: true, message: 'Si el correo corresponde al propietario, recibirás el enlace de acceso.' },
      { status: 200 },
    );
  }

  let email = '';
  try {
    const body = (await request.json()) as { email?: unknown };
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase();
  } catch {
    return NextResponse.json({ ok: false, error: 'Solicitud no válida.' }, { status: 400 });
  }

  const genericOk = NextResponse.json(
    { ok: true, message: 'Si el correo corresponde al propietario, recibirás el enlace de acceso.' },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );

  if (!email || !email.includes('@')) return genericOk;

  try {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://www.curileta.com').replace(/\/$/, '');
    if (!resendKey || !fromEmail) return genericOk;

    const contactTo = process.env.CONTACT_TO_EMAIL?.trim().toLowerCase();
    let isAuthorizedOwner = Boolean(contactTo && email === contactTo);

    if (!isAuthorizedOwner) {
      const supabase = createSupabaseAdminClient();
      const { data: owners } = await supabase
        .from('admin_profiles')
        .select('user_id')
        .eq('role', 'owner')
        .eq('is_active', true);

      if (owners && owners.length > 0) {
        for (const owner of owners) {
          const { data: userRes } = await supabase.auth.admin.getUserById(owner.user_id);
          if (userRes?.user?.email?.toLowerCase() === email) {
            isAuthorizedOwner = true;
            break;
          }
        }
      }
    }

    if (!isAuthorizedOwner) return genericOk;

    const currentCode = await revealAdminGateCode();
    if (!currentCode) return genericOk;

    const secretUrl = `${siteUrl}/puerta/${encodeURIComponent(currentCode)}`;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: 'Recuperación de puerta secreta · Curileta Admin',
        text: `Has solicitado recuperar el enlace secreto de administración de Curileta.\n\nEnlace de acceso:\n${secretUrl}\n\nSi no fuiste tú, puedes ignorar este mensaje.`,
      }),
    });
  } catch {
    // Keep silent generic response
  }

  return genericOk;
}
