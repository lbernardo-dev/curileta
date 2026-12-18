import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { syncYouTubeChannelAndCatalog } from '@/lib/youtube-sync.server';

export const runtime = 'nodejs';

export async function POST() {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  try {
    const result = await syncYouTubeChannelAndCatalog(identity.email || 'admin-sync');
    return NextResponse.json({ success: true, result }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'No se pudo sincronizar con YouTube.';
    const status = message.includes('YOUTUBE_API_KEY') ? 503 : 502;
    return NextResponse.json({ success: false, error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
