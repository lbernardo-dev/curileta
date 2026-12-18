import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminGateCode } from '@/lib/admin-gate.server';
import { ADMIN_GATE_COOKIE, createAdminGateCookieValue } from '@/lib/admin-gate-token';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const ok = await verifyAdminGateCode(code);

  if (!ok) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const cookieValue = await createAdminGateCookieValue();
  const target = new URL('/admin/login', request.url);
  const response = NextResponse.redirect(target, 307);

  response.cookies.set(ADMIN_GATE_COOKIE, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 12,
  });

  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
