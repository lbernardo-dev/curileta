import { NextRequest, NextResponse } from 'next/server';
import { assertInstallerAccess } from '@/lib/installer-auth.server';
import { restoreDatabaseBackup } from '@/lib/backup.server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  await assertInstallerAccess();

  let body: { supabaseUrl?: unknown; serviceRoleKey?: unknown; backup?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ success: false, error: 'Cuerpo JSON no válido.' }, { status: 400 });
  }

  const supabaseUrl = typeof body.supabaseUrl === 'string' ? body.supabaseUrl.trim() : '';
  const serviceRoleKey = typeof body.serviceRoleKey === 'string' ? body.serviceRoleKey.trim() : '';

  const target = supabaseUrl && serviceRoleKey
    ? { supabaseUrl, serviceRoleKey }
    : undefined;

  try {
    const result = await restoreDatabaseBackup(body.backup, target);
    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (cause) {
    return NextResponse.json(
      { success: false, error: cause instanceof Error ? cause.message : 'No se pudo importar el backup.' },
      { status: 400 },
    );
  }
}
