import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const mfaVerifyAttempts = new Map<string, { count: number; resetAt: number }>();

function checkMfaRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = mfaVerifyAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    mfaVerifyAttempts.set(key, { count: 1, resetAt: now + 5 * 60_000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
  if (!checkMfaRateLimit(ip)) {
    return NextResponse.json(
      { success: false, error: 'Demasiados intentos de código 2FA. Espera 5 minutos.' },
      { status: 429 },
    );
  }

  let body: { factorId?: unknown; code?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ success: false, error: 'Datos no válidos.' }, { status: 400 });
  }

  const factorId = typeof body.factorId === 'string' ? body.factorId.trim() : '';
  const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : '';
  if (!factorId || code.length !== 6) {
    return NextResponse.json({ success: false, error: 'Introduce el código de 6 dígitos.' }, { status: 400 });
  }

  const auth = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await auth.auth.getUser();
  if (userError || !user) {
    return NextResponse.json({ success: false, error: 'Sesión expirada. Inicia sesión de nuevo.' }, { status: 401 });
  }

  const { data: profile } = await createSupabaseAdminClient()
    .from('admin_profiles')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!profile) {
    return NextResponse.json({ success: false, error: 'Acceso no autorizado.' }, { status: 403 });
  }

  const { error: verifyError } = await auth.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });

  if (verifyError) {
    return NextResponse.json(
      { success: false, error: 'El código 2FA es incorrecto o ha caducado.' },
      { status: 401 },
    );
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
}
