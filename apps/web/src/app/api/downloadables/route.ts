import { NextRequest, NextResponse } from 'next/server';
import { incrementDownloadableCounter, listPublicDownloadables } from '@/lib/downloadables.server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const items = await listPublicDownloadables({
    kind: searchParams.get('kind') || undefined,
    season: searchParams.get('season') || undefined,
    locale: searchParams.get('locale') || undefined,
    ageRange: searchParams.get('ageRange') || undefined,
  });

  return NextResponse.json(
    { success: true, items },
    { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } },
  );
}

export async function POST(request: NextRequest) {
  let body: { slug?: string } | null = null;
  try {
    body = (await request.json()) as { slug?: string };
  } catch {
    body = null;
  }

  const slug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ success: false, error: 'Invalid slug' }, { status: 400 });
  }

  const downloadCount = await incrementDownloadableCounter(slug);
  return NextResponse.json({ success: true, downloadCount });
}
