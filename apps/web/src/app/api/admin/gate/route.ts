import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import {
  generateGateCode,
  getAdminGateStatus,
  revealAdminGateCode,
  saveAdminGateSettings,
} from '@/lib/admin-gate.server';
import { ADMIN_GATE_COOKIE, createAdminGateCookieValue } from '@/lib/admin-gate-token';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  await requireAdmin(['owner']);
  const status = await getAdminGateStatus();
  const reveal = request.nextUrl.searchParams.get('reveal') === '1';
  const revealedCode = reveal ? await revealAdminGateCode() : undefined;

  return NextResponse.json(
    { ...status, ...(revealedCode !== undefined ? { revealedCode } : {}) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function PUT(request: NextRequest) {
  const identity = await requireAdmin(['owner']);

  let body: { gateEnabled?: unknown; newCode?: unknown; regenerate?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });
  }

  const gateEnabled = Boolean(body.gateEnabled);
  const regenerate = Boolean(body.regenerate);
  const rawNewCode = typeof body.newCode === 'string' && body.newCode.trim() ? body.newCode.trim() : undefined;
  const finalCode = regenerate ? generateGateCode() : rawNewCode;

  try {
    const result = await saveAdminGateSettings({
      gateEnabled,
      newCode: finalCode,
      updatedBy: identity.userId,
    });

    const response = NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );

    // Grant current owner session the gate cookie so they don't lock themselves out
    const cookieValue = await createAdminGateCookieValue();
    response.cookies.set(ADMIN_GATE_COOKIE, cookieValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (cause) {
    return NextResponse.json(
      { success: false, error: cause instanceof Error ? cause.message : 'No se pudo guardar.' },
      { status: 400 },
    );
  }
}
