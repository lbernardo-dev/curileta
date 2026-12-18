'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, DatabaseBackup, Download, HardDriveUpload, RefreshCw } from 'lucide-react';

interface BackupItem {
  id: string;
  kind: 'full' | 'incremental';
  schema_version: string;
  row_count: number;
  byte_size: number;
  created_at: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupsManager() {
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<'full' | 'incremental' | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function refreshBackups() {
    try {
      const res = await fetch('/api/admin/backups', { cache: 'no-store' });
      const data = await res.json();
      setBackups(Array.isArray(data.backups) ? data.backups : []);
      setAvailable(data.available !== false);
    } catch {
      setAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/backups', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setBackups(Array.isArray(data.backups) ? data.backups : []);
        setAvailable(data.available !== false);
      })
      .catch(() => {
        if (!cancelled) setAvailable(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function createBackup(kind: 'full' | 'incremental') {
    setCreating(kind);
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'No se pudo crear el backup.');
      }
      setNotice(
        `Copia ${data.backup.kind === 'full' ? 'completa' : 'incremental'} creada (${data.backup.row_count} registros · ${formatBytes(data.backup.byte_size)}).`,
      );
      await refreshBackups();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear el backup.');
    } finally {
      setCreating(null);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-xl font-bold">
            <DatabaseBackup className="h-5 w-5 text-emerald-500" />
            <span>Copias de seguridad e Instalador Web</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Backup incremental automático cada 24 horas (03:00 UTC vía <code className="text-xs">/api/cron/backup</code>) y copias manuales descargables para el instalador web.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={creating !== null || !available}
            onClick={() => void createBackup('incremental')}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${creating === 'incremental' ? 'animate-spin' : ''}`} />
            {creating === 'incremental' ? 'Creando…' : 'Backup incremental ahora'}
          </button>

          <button
            type="button"
            disabled={creating !== null || !available}
            onClick={() => void createBackup('full')}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
          >
            <HardDriveUpload className="h-3.5 w-3.5" />
            {creating === 'full' ? 'Creando…' : 'Backup completo'}
          </button>

          <Link
            href="/install"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            Abrir Instalador Web
          </Link>
        </div>
      </div>

      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}

      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-[#181818]" />
      ) : backups.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#313131]">
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-[#181818] dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Fecha</th>
                <th className="px-4 py-2.5">Tipo</th>
                <th className="px-4 py-2.5">Registros</th>
                <th className="px-4 py-2.5">Tamaño</th>
                <th className="px-4 py-2.5 text-right">Archivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#313131]">
              {backups.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(b.created_at))}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 font-bold ${b.kind === 'full' ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200' : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'}`}>
                      {b.kind === 'full' ? 'Completo' : 'Incremental 24h'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-semibold tabular-nums">{b.row_count.toLocaleString('es-ES')}</td>
                  <td className="px-4 py-2.5 tabular-nums">{formatBytes(b.byte_size)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <a
                      href={`/api/admin/backups/${b.id}/download`}
                      className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar .json
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-[#3d3d3d] dark:text-slate-400">
          Aún no hay copias de seguridad registradas. Pulsa «Backup incremental ahora» para generar la primera copia base.
        </p>
      )}
    </section>
  );
}
