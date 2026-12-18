import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createPreviewToken, isSafeRelativePath } from '@/lib/preview-token.server';

export async function POST(request: NextRequest) {
  await requireAdmin(['owner', 'admin', 'editor']);

  let body: Record<string, unknown> | null = null;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  const path = body?.path;
  if (!isSafeRelativePath(path)) {
    return NextResponse.json({ error: 'Ruta de vista previa no válida.' }, { status: 400 });
  }

  const contentType = typeof body?.contentType === 'string' ? body.contentType.slice(0, 80) : undefined;
  const contentId = typeof body?.contentId === 'string' ? body.contentId.slice(0, 120) : undefined;

  const token = createPreviewToken({ path, contentType, contentId });
  if (!token) {
    return NextResponse.json({ error: 'No hay clave de firma configurada para vistas previas.' }, { status: 503 });
  }

  const previewUrl = `/api/preview?token=${encodeURIComponent(token)}`;
  return NextResponse.json(
    { success: true, previewUrl, expiresInSeconds: 7200 },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
