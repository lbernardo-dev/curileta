import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { syncYouTubeChannelAndCatalog } from '@/lib/youtube-sync.server';

export const runtime = 'nodejs';

export async function POST() {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  try {
    const result = await syncYouTubeChannelAndCatalog(identity.userId);
    return NextResponse.json({ success: true, result }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (cause) {
    const rawMessage = cause instanceof Error
      ? cause.message
      : (cause && typeof cause === 'object' && 'message' in cause && typeof (cause as { message?: unknown }).message === 'string')
        ? (cause as { message: string }).message
        : 'No se pudo sincronizar con YouTube.';
    const status = rawMessage.includes('YOUTUBE_API_KEY') ? 503 : 502;
    return NextResponse.json({ success: false, error: rawMessage }, { status, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
