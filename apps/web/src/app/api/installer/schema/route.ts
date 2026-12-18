import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { assertInstallerAccess } from '@/lib/installer-auth.server';
import { SCHEMA_VERSION } from '@/lib/installer-manifest';

export const runtime = 'nodejs';

function resolveMigrationsDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'supabase/migrations'),
    path.resolve(process.cwd(), '../../supabase/migrations'),
  ];
  return candidates.find((dir) => existsSync(dir)) || null;
}

export async function GET() {
  await assertInstallerAccess();

  const dir = resolveMigrationsDir();
  if (!dir) {
    return NextResponse.json({ error: 'No se encontró el directorio supabase/migrations.' }, { status: 404 });
  }

  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  const chunks = files.map((file) => {
    const sql = readFileSync(path.join(dir, file), 'utf8');
    return `-- ============================================================\n-- Migration: ${file}\n-- ============================================================\n\n${sql.trim()}\n`;
  });

  const header = `-- Las Aventuras de Curileta · Consolidated Schema Bundle\n-- Schema Version: ${SCHEMA_VERSION}\n-- Total migrations: ${files.length}\n\n`;
  const bundle = `${header}${chunks.join('\n')}`;

  return new NextResponse(bundle, {
    status: 200,
    headers: {
      'Content-Type': 'application/sql; charset=utf-8',
      'Content-Disposition': `attachment; filename="curileta-schema-${SCHEMA_VERSION}.sql"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
