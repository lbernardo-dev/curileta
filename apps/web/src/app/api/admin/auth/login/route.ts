import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit.server';

export async function POST(request: NextRequest) {
  const rateLimit = await consumeRateLimit({
    scope: 'admin:auth:login',
    identifier: getClientIpFromHeaders(request.headers),
    limit: 5,
    windowSeconds: 900,
    fallback: 'deny',
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Demasiados intentos de acceso. Por favor, espera 15 minutos antes de volver a intentarlo.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, rateLimit.retryAfterSeconds)),
          'Cache-Control': 'private, no-store',
        },
      },
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 2_000) return NextResponse.json({ success: false, error: 'La solicitud supera el tamaño permitido.' }, { status: 413 });
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NextResponse.json({ success: false, error: 'La solicitud no tiene un formato válido.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ success: false, error: 'La solicitud no tiene un formato válido.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().slice(0, 320) : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password || password.length > 1024) {
    return NextResponse.json({ success: false, error: 'Escribe tu correo y contraseña.' }, { status: 400 });
  }

  try {
    const auth = await createSupabaseServerClient();
    const { error: signInError } = await auth.auth.signInWithPassword({ email, password });
    if (signInError) {
      const status = signInError.status === 429 ? 429 : 401;
      return NextResponse.json({
        success: false,
        error: status === 429
          ? 'Se han realizado demasiados intentos. Espera antes de volver a probar.'
          : 'No se pudo validar el acceso.',
      }, { status });
    }

    const { data: { user } } = await auth.auth.getUser();
    if (!user) {
      await auth.auth.signOut();
      return NextResponse.json({ success: false, error: 'No tienes acceso al panel.' }, { status: 403 });
    }

    const admin = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await admin
      .from('admin_profiles')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await auth.auth.signOut();
      return NextResponse.json({ success: false, error: 'No tienes acceso al panel.' }, { status: 403 });
    }

    const { data: factorsData } = await auth.auth.mfa.listFactors();
    const verifiedTotp = factorsData?.totp?.find((f) => f.status === 'verified');
    if (verifiedTotp) {
      return NextResponse.json({
        success: true,
        mfaRequired: true,
        factorId: verifiedTotp.id,
      });
    }

    return NextResponse.json({ success: true, mfaRequired: false });
  } catch {
    return NextResponse.json(
      { success: false, error: 'El acceso al panel todavía no está configurado.' },
      { status: 503 }
    );
  }
}
