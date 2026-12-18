import { NextRequest, NextResponse } from 'next/server';
import { createDatabaseBackup } from '@/lib/backup.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization') || '';

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const backup = await createDatabaseBackup({
      kind: 'incremental',
      createdBy: null,
    });
    return NextResponse.json(
      {
        success: true,
        backupId: backup.id,
        kind: backup.kind,
        rowCount: backup.row_count,
        byteSize: backup.byte_size,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (cause) {
    return NextResponse.json(
      { success: false, error: cause instanceof Error ? cause.message : 'Backup incremental fallido.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
