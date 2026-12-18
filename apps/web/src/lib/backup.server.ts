import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { BACKUP_TABLES, SCHEMA_VERSION } from '@/lib/installer-manifest';

export interface BackupPayload {
  format: 'curileta-backup-v1';
  kind: 'full' | 'incremental';
  schemaVersion: string;
  createdAt: string;
  sinceAt: string | null;
  baseBackupId: string | null;
  tables: Record<string, Array<Record<string, unknown>>>;
}

export interface BackupRecord {
  id: string;
  kind: 'full' | 'incremental';
  base_backup_id: string | null;
  since_at: string | null;
  schema_version: string;
  row_count: number;
  byte_size: number;
  tables_summary: Record<string, number>;
  storage_path: string;
  created_by: string | null;
  created_at: string;
}

const BACKUP_BUCKET = 'curileta-backups';

export async function listSystemBackups(): Promise<{ backups: BackupRecord[]; available: boolean }> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('system_backups')
      .select('id, kind, base_backup_id, since_at, schema_version, row_count, byte_size, tables_summary, storage_path, created_by, created_at')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) return { backups: [], available: false };
    return { backups: (data || []) as BackupRecord[], available: true };
  } catch {
    return { backups: [], available: false };
  }
}

export async function createDatabaseBackup(options: {
  kind: 'full' | 'incremental';
  createdBy?: string | null;
}): Promise<BackupRecord> {
  const supabase = createSupabaseAdminClient();
  const now = new Date();
  const nowIso = now.toISOString();

  let effectiveKind: 'full' | 'incremental' = options.kind;
  let sinceAt: string | null = null;
  let baseBackupId: string | null = null;

  if (effectiveKind === 'incremental') {
    const { data: latest } = await supabase
      .from('system_backups')
      .select('id, kind, base_backup_id, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!latest) {
      effectiveKind = 'full';
    } else {
      baseBackupId = latest.base_backup_id || latest.id;
      const sinceDate = new Date(new Date(latest.created_at).getTime() - 5 * 60_000);
      sinceAt = sinceDate.toISOString();
    }
  }

  const tables: Record<string, Array<Record<string, unknown>>> = {};
  const tablesSummary: Record<string, number> = {};
  let totalRows = 0;

  for (const spec of BACKUP_TABLES) {
    try {
      let query = supabase.from(spec.table).select('*');
      if (effectiveKind === 'incremental' && sinceAt && spec.incrementalColumn) {
        const filterValue = spec.incrementalColumn === 'day' ? sinceAt.slice(0, 10) : sinceAt;
        query = query.gte(spec.incrementalColumn, filterValue);
      }
      const { data, error } = await query.limit(10000);
      if (error || !data) {
        tables[spec.table] = [];
        tablesSummary[spec.table] = 0;
        continue;
      }
      const rows = data as Array<Record<string, unknown>>;
      tables[spec.table] = rows;
      tablesSummary[spec.table] = rows.length;
      totalRows += rows.length;
    } catch {
      tables[spec.table] = [];
      tablesSummary[spec.table] = 0;
    }
  }

  const payload: BackupPayload = {
    format: 'curileta-backup-v1',
    kind: effectiveKind,
    schemaVersion: SCHEMA_VERSION,
    createdAt: nowIso,
    sinceAt,
    baseBackupId,
    tables,
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const byteSize = Buffer.byteLength(jsonString, 'utf8');
  const stamp = nowIso.replace(/[:.]/g, '-');
  const storagePath = `backups/${effectiveKind}-${stamp}.json`;

  const { error: uploadError } = await supabase.storage
    .from(BACKUP_BUCKET)
    .upload(storagePath, jsonString, {
      contentType: 'application/json',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`No se pudo subir el backup al almacenamiento: ${uploadError.message}`);
  }

  const { data: inserted, error: insertError } = await supabase
    .from('system_backups')
    .insert({
      kind: effectiveKind,
      base_backup_id: baseBackupId,
      since_at: sinceAt,
      schema_version: SCHEMA_VERSION,
      row_count: totalRows,
      byte_size: byteSize,
      tables_summary: tablesSummary,
      storage_path: storagePath,
      created_by: options.createdBy || null,
    })
    .select('id, kind, base_backup_id, since_at, schema_version, row_count, byte_size, tables_summary, storage_path, created_by, created_at')
    .single();

  if (insertError || !inserted) {
    throw new Error(insertError?.message || 'No se pudo registrar el backup en la base de datos.');
  }

  return inserted as BackupRecord;
}

export async function downloadBackupFile(id: string): Promise<{ filename: string; content: string }> {
  const supabase = createSupabaseAdminClient();
  const { data: record, error } = await supabase
    .from('system_backups')
    .select('id, kind, storage_path, created_at')
    .eq('id', id)
    .single();

  if (error || !record) {
    throw new Error('Copia de seguridad no encontrada.');
  }

  const { data: fileBlob, error: downloadError } = await supabase.storage
    .from(BACKUP_BUCKET)
    .download(record.storage_path);

  if (downloadError || !fileBlob) {
    throw new Error(downloadError?.message || 'No se pudo descargar el archivo del backup.');
  }

  const content = await fileBlob.text();
  const filename = `curileta-backup-${record.kind}-${record.created_at.slice(0, 10)}.json`;
  return { filename, content };
}

export async function restoreDatabaseBackup(
  rawBackup: unknown,
  target?: { supabaseUrl: string; serviceRoleKey: string },
): Promise<{ restoredRows: number; tableResults: Array<{ table: string; restored: number; error?: string }> }> {
  if (!rawBackup || typeof rawBackup !== 'object') {
    throw new Error('Archivo de backup no válido.');
  }
  const backup = rawBackup as Partial<BackupPayload>;
  if (backup.format !== 'curileta-backup-v1' || !backup.tables || typeof backup.tables !== 'object') {
    throw new Error('Formato de backup no reconocido (se espera curileta-backup-v1).');
  }

  const client: SupabaseClient = target
    ? createClient(target.supabaseUrl, target.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
    : createSupabaseAdminClient();

  const tableResults: Array<{ table: string; restored: number; error?: string }> = [];
  let restoredRows = 0;

  for (const spec of BACKUP_TABLES) {
    const rows = backup.tables[spec.table];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    let tableRestored = 0;
    let tableError: string | undefined;

    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await client
        .from(spec.table)
        .upsert(chunk, { onConflict: spec.onConflict });

      if (error) {
        tableError = error.message;
        break;
      }
      tableRestored += chunk.length;
    }

    restoredRows += tableRestored;
    tableResults.push({ table: spec.table, restored: tableRestored, ...(tableError ? { error: tableError } : {}) });
  }

  return { restoredRows, tableResults };
}
