import { NextRequest, NextResponse } from 'next/server';
import { PUBLIC_API_CACHE_CONTROL, PRIVATE_API_NO_STORE } from '@/lib/api-cache';
import { incrementDownloadableCounter, listPublicDownloadables } from '@/lib/downloadables.server';
import { consumeRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit.server';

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
    { headers: { 'Cache-Control': PUBLIC_API_CACHE_CONTROL } },
  );
}

export async function POST(request: NextRequest) {
  const rateLimit = await consumeRateLimit({
    scope: 'downloadables:increment',
    identifier: getClientIpFromHeaders(request.headers),
    limit: 10,
    windowSeconds: 60,
    fallback: 'memory',
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Demasiadas solicitudes. Espera un momento.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, rateLimit.retryAfterSeconds)),
          'Cache-Control': PRIVATE_API_NO_STORE,
        },
      },
    );
  }

  let body: { slug?: string } | null = null;
  try {
    body = (await request.json()) as { slug?: string };
  } catch {
    body = null;
  }

  const slug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json(
      { success: false, error: 'Invalid slug' },
      { status: 400, headers: { 'Cache-Control': PRIVATE_API_NO_STORE } },
    );
  }

  try {
    const downloadCount = await incrementDownloadableCounter(slug);
    return NextResponse.json(
      { success: true, downloadCount },
      { headers: { 'Cache-Control': PRIVATE_API_NO_STORE } },
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'No se pudo registrar la descarga.' },
      { status: 503, headers: { 'Cache-Control': PRIVATE_API_NO_STORE } },
    );
  }
}
