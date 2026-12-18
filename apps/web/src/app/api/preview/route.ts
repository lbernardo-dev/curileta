import { draftMode, cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { verifyPreviewToken } from '@/lib/preview-token.server';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const payload = verifyPreviewToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Enlace de vista previa inválido o caducado.' }, { status: 401 });
  }

  const draft = await draftMode();
  draft.enable();

  const cookieStore = await cookies();
  cookieStore.set('curileta-preview-ui', '1', {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7200,
  });

  if (payload.contentType || payload.contentId) {
    cookieStore.set(
      'curileta-preview-target',
      JSON.stringify({ contentType: payload.contentType || null, contentId: payload.contentId || null }),
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 7200,
      },
    );
  }

  return NextResponse.redirect(new URL(payload.path, request.url));
}
