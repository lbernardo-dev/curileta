import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import {
  INSTALLER_UNLOCK_COOKIE,
  isInitialInstallMode,
  signInstallerUnlockToken,
} from '@/lib/installer-auth.server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!isInitialInstallMode()) {
    return NextResponse.json({ ok: false, error: 'Instancia ya configurada.' }, { status: 400 });
  }

  const expected = process.env.INSTALLER_SETUP_TOKEN?.trim();
  if (!expected) {
    return NextResponse.json({ ok: true });
  }

  let candidate = '';
  try {
    const body = (await request.json()) as { token?: unknown };
    if (typeof body.token === 'string') candidate = body.token.trim();
  } catch {
    return NextResponse.json({ ok: false, error: 'Datos no válidos.' }, { status: 400 });
  }

  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (!candidate || a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false, error: 'Código de instalación incorrecto.' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  res.cookies.set(INSTALLER_UNLOCK_COOKIE, signInstallerUnlockToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 6,
  });
  return res;
}
