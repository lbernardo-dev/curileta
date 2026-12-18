import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { SITE_MEDIA_BUCKET } from '@/lib/site-media.server';

export const runtime = 'nodejs';

const ALLOWED_AUDIO_MIME: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
};

const MAX_AUDIO_BYTES = 30 * 1024 * 1024;

export async function POST(request: Request) {
  await requireAdmin(['owner', 'admin', 'editor']);
  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  const scope = String(formData?.get('scope') || '');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Selecciona un archivo de audio.' }, { status: 400 });
  }
  if (scope !== 'letter' && scope !== 'book-chapter') {
    return NextResponse.json({ error: 'Ámbito de audio no válido.' }, { status: 400 });
  }

  const mime = (file.type || '').toLowerCase();
  const extFromName = file.name.split('.').pop()?.toLowerCase() || '';
  const extension = ALLOWED_AUDIO_MIME[mime] || (['mp3', 'm4a', 'ogg', 'wav'].includes(extFromName) ? extFromName : '');
  if (!extension) {
    return NextResponse.json({ error: 'Formato no compatible. Usa MP3, M4A, OGG o WAV.' }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: 'El audio debe pesar menos de 30 MB.' }, { status: 400 });
  }

  const prefix = scope === 'letter' ? 'letters/audio' : 'books/chapters-audio';
  const storagePath = `${prefix}/${crypto.randomUUID()}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const supabase = createSupabaseAdminClient();

  const { error } = await supabase.storage.from(SITE_MEDIA_BUCKET).upload(storagePath, buffer, {
    contentType: mime || `audio/${extension}`,
    cacheControl: 'public, max-age=31536000, immutable',
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: 'No se pudo subir el audio al almacenamiento.' }, { status: 500 });
  }

  const { data: urlData } = supabase.storage.from(SITE_MEDIA_BUCKET).getPublicUrl(storagePath);
  return NextResponse.json(
    { url: urlData.publicUrl, path: storagePath },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
