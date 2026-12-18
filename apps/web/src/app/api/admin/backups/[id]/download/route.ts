import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { downloadBackupFile } from '@/lib/backup.server';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await requireAdmin(['owner', 'admin']);
  const { id } = await context.params;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Identificador no válido.' }, { status: 400 });
  }

  try {
    const { filename, content } = await downloadBackupFile(id);
    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : 'No se pudo descargar el backup.' },
      { status: 404 },
    );
  }
}
