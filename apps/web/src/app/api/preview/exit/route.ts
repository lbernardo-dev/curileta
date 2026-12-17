import { draftMode, cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { isSafeRelativePath } from '@/lib/preview-token.server';

export async function GET(request: NextRequest) {
  const draft = await draftMode();
  draft.disable();

  const cookieStore = await cookies();
  cookieStore.delete('curileta-preview-target');
  cookieStore.delete('curileta-preview-ui');

  const redirectTo = request.nextUrl.searchParams.get('redirect');
  const target = isSafeRelativePath(redirectTo) ? redirectTo : '/es';
  return NextResponse.redirect(new URL(target, request.url));
}
