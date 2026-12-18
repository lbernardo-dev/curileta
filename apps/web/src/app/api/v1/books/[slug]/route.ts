import { NextRequest, NextResponse } from 'next/server';
import { noStoreJsonHeaders, publicJsonHeaders } from '@/lib/api-cache';
import { cmsProvider } from '@/lib/cms';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || 'es';

  try {
    const book = await cmsProvider.getBookBySlug(slug, locale);
    if (!book) {
      return NextResponse.json(
        { success: false, error: `Book with slug '${slug}' not found` },
        { status: 404, headers: noStoreJsonHeaders() },
      );
    }
    return NextResponse.json({ success: true, data: book }, { headers: publicJsonHeaders() });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Internal error' },
      { status: 500, headers: noStoreJsonHeaders() }
    );
  }
}
