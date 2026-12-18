import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createDatabaseBackup, listSystemBackups } from '@/lib/backup.server';

export const runtime = 'nodejs';

export async function GET() {
  await requireAdmin(['owner', 'admin']);
  const result = await listSystemBackups();
  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin']);
  let kind: 'full' | 'incremental' = 'incremental';
  try {
    const body = (await request.json()) as { kind?: unknown };
    if (body?.kind === 'full') kind = 'full';
  } catch {
    // Default to incremental
  }

  try {
    const record = await createDatabaseBackup({
      kind,
      createdBy: identity.userId,
    });
    return NextResponse.json({ success: true, backup: record }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (cause) {
    return NextResponse.json(
      { success: false, error: cause instanceof Error ? cause.message : 'No se pudo crear la copia de seguridad.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
