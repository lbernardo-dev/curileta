import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { assertInstallerAccess } from '@/lib/installer-auth.server';
import { BACKUP_TABLES, REQUIRED_STORAGE_BUCKETS } from '@/lib/installer-manifest';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  await assertInstallerAccess();

  let body: { supabaseUrl?: unknown; serviceRoleKey?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'Datos no válidos.' }, { status: 400 });
  }

  const supabaseUrl = typeof body.supabaseUrl === 'string' ? body.supabaseUrl.trim() : '';
  const serviceRoleKey = typeof body.serviceRoleKey === 'string' ? body.serviceRoleKey.trim() : '';

  if (!supabaseUrl.startsWith('https://') || !serviceRoleKey) {
    return NextResponse.json(
      { ok: false, error: 'Introduce una URL HTTPS de Supabase y una Service Role Key válida.' },
      { status: 400 },
    );
  }

  try {
    const client = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tableChecks = await Promise.all(
      BACKUP_TABLES.map(async (spec) => {
        const { error } = await client.from(spec.table).select('*', { head: true, count: 'exact' }).limit(1);
        return { table: spec.table, label: spec.label, ok: !error };
      }),
    );

    const bucketChecks = await Promise.all(
      REQUIRED_STORAGE_BUCKETS.map(async (b) => {
        const { error } = await client.storage.getBucket(b.id);
        return { id: b.id, label: b.label, ok: !error };
      }),
    );

    return NextResponse.json(
      {
        ok: true,
        connected: true,
        tablesReady: tableChecks.filter((t) => t.ok).length,
        tablesTotal: tableChecks.length,
        tableChecks,
        bucketChecks,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (cause) {
    return NextResponse.json(
      { ok: false, error: cause instanceof Error ? cause.message : 'No se pudo conectar con Supabase.' },
      { status: 502 },
    );
  }
}
