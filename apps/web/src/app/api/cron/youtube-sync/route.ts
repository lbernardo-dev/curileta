import { NextRequest, NextResponse } from 'next/server';
import { syncYouTubeChannelAndCatalog } from '@/lib/youtube-sync.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ success: false, error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const result = await syncYouTubeChannelAndCatalog('cron:youtube-sync');
    return NextResponse.json({ success: true, result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'No se pudo completar la sincronización diaria de YouTube.';
    const status = message.includes('YOUTUBE_API_KEY') ? 503 : 502;
    return NextResponse.json({ success: false, error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
}
