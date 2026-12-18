'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileCode2,
  Globe,
  KeyRound,
  Plug,
  Rocket,
  Server,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  BACKUP_TABLES,
  INSTALLER_ENV_FIELDS,
  SCHEMA_VERSION,
  type InstallerEnvField,
} from '@/lib/installer-manifest';

interface InstallerWizardProps {
  initialInstall: boolean;
  configuredEnvKeys: string[];
}

interface ConnectionCheckResult {
  ok: boolean;
  tablesReady: number;
  tablesTotal: number;
  tableChecks: Array<{ table: string; label: string; ok: boolean }>;
  bucketChecks: Array<{ id: string; label: string; ok: boolean }>;
  error?: string;
}

interface ParsedBackupPreview {
  raw: unknown;
  kind: string;
  schemaVersion: string;
  createdAt: string;
  totalRows: number;
  tables: Array<{ table: string; rows: number }>;
}

const STEPS = [
  { id: 1, title: 'Entorno', icon: Server },
  { id: 2, title: 'Base de datos', icon: Database },
  { id: 3, title: 'Dominio y claves', icon: KeyRound },
  { id: 4, title: 'Integraciones', icon: Plug },
  { id: 5, title: 'Importar backup', icon: Upload },
  { id: 6, title: 'Exportar .env', icon: Rocket },
] as const;

function generateRandomSecret(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  window.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-[#3d3d3d] dark:bg-[#141414] dark:text-white';

export function InstallerWizard({ initialInstall, configuredEnvKeys }: InstallerWizardProps) {
  const [step, setStep] = useState(1);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const f of INSTALLER_ENV_FIELDS) {
      initial[f.key] = f.defaultValue || '';
    }
    return initial;
  });

  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<ConnectionCheckResult | null>(null);
  const [backupPreview, setBackupPreview] = useState<ParsedBackupPreview | null>(null);
  const [backupError, setBackupError] = useState('');
  const [importingBackup, setImportingBackup] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    restoredRows?: number;
    tableResults?: Array<{ table: string; restored: number; error?: string }>;
    error?: string;
  } | null>(null);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const configuredSet = useMemo(() => new Set(configuredEnvKeys), [configuredEnvKeys]);

  const setField = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  async function handleTestConnection() {
    setTestingConn(true);
    setConnResult(null);
    try {
      const response = await fetch('/api/installer/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseUrl: values.NEXT_PUBLIC_SUPABASE_URL,
          serviceRoleKey: values.SUPABASE_SERVICE_ROLE_KEY,
        }),
      });
      const data = (await response.json()) as ConnectionCheckResult;
      setConnResult(data);
    } catch (cause) {
      setConnResult({
        ok: false,
        tablesReady: 0,
        tablesTotal: BACKUP_TABLES.length,
        tableChecks: [],
        bucketChecks: [],
        error: cause instanceof Error ? cause.message : 'Error de red probando conexión.',
      });
    } finally {
      setTestingConn(false);
    }
  }

  async function handleBackupFile(file: File | null) {
    setBackupError('');
    setImportResult(null);
    setBackupPreview(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        format?: string;
        kind?: string;
        schemaVersion?: string;
        createdAt?: string;
        tables?: Record<string, unknown[]>;
      };
      if (parsed.format !== 'curileta-backup-v1' || !parsed.tables || typeof parsed.tables !== 'object') {
        throw new Error('El archivo no tiene el formato curileta-backup-v1.');
      }

      const tableEntries = Object.entries(parsed.tables)
        .filter(([, rows]) => Array.isArray(rows) && rows.length > 0)
        .map(([table, rows]) => ({ table, rows: rows.length }));

      const totalRows = tableEntries.reduce((sum, t) => sum + t.rows, 0);
      setBackupPreview({
        raw: parsed,
        kind: parsed.kind || 'full',
        schemaVersion: parsed.schemaVersion || 'desconocida',
        createdAt: parsed.createdAt || '',
        totalRows,
        tables: tableEntries,
      });
    } catch (cause) {
      setBackupError(cause instanceof Error ? cause.message : 'No se pudo leer el archivo JSON.');
    }
  }

  async function handleImportBackup() {
    if (!backupPreview) return;
    setImportingBackup(true);
    setImportResult(null);
    try {
      const response = await fetch('/api/installer/import-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseUrl: values.NEXT_PUBLIC_SUPABASE_URL,
          serviceRoleKey: values.SUPABASE_SERVICE_ROLE_KEY,
          backup: backupPreview.raw,
        }),
      });
      const data = await response.json();
      setImportResult(data);
    } catch (cause) {
      setImportResult({
        success: false,
        error: cause instanceof Error ? cause.message : 'Error importando el backup.',
      });
    } finally {
      setImportingBackup(false);
    }
  }

  const envFileContent = useMemo(() => {
    const lines = [
      `# Las Aventuras de Curileta - Configuracion de Produccion`,
      `# Schema Version: ${SCHEMA_VERSION}`,
      '',
    ];
    for (const field of INSTALLER_ENV_FIELDS) {
      const val = values[field.key]?.trim() || field.defaultValue || '';
      lines.push(`# ${field.label}${field.required ? ' (Obligatoria)' : ' (Opcional)'}`);
      lines.push(`${field.key}=${val}`);
      lines.push('');
    }
    return lines.join('\n');
  }, [values]);

  function downloadEnvFile() {
    const blob = new Blob([envFileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '.env.production';
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyEnvFile() {
    void navigator.clipboard.writeText(envFileContent).then(() => {
      setCopiedEnv(true);
      window.setTimeout(() => setCopiedEnv(false), 2500);
    });
  }

  function renderFields(stepName: InstallerEnvField['step']) {
    const list = INSTALLER_ENV_FIELDS.filter((f) => f.step === stepName);
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((field) => {
          const isConfiguredOnServer = configuredSet.has(field.key);
          return (
            <div key={field.key} className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#1a1a1a]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`env-${field.key}`} className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {field.label} {field.required && <span className="text-rose-500">*</span>}
                </label>
                {isConfiguredOnServer && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Activa en servidor
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">{field.key}</p>
              <div className="flex gap-2">
                <input
                  id={`env-${field.key}`}
                  type={field.secret ? 'password' : 'text'}
                  value={values[field.key] || ''}
                  onChange={(e) => setField(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className={inputClass}
                />
                {(field.key === 'CRON_SECRET' || field.key === 'PREVIEW_SIGNING_SECRET') && (
                  <button
                    type="button"
                    onClick={() => setField(field.key, generateRandomSecret(24))}
                    className="shrink-0 rounded-xl border border-slate-300 px-3 text-xs font-bold hover:bg-slate-200 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
                  >
                    Generar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{field.description}</p>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 text-slate-900 dark:text-white">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Instalador Web y Migrador · Esquema {SCHEMA_VERSION}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            Asistente de Despliegue de Curileta
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {initialInstall
              ? 'Configura tu base de datos, variables técnicas e importa un backup para poner la web en marcha.'
              : 'Instancia activa detectada. Puedes verificar otro servidor destino, descargar el SQL consolidado o importar un backup.'}
          </p>
        </div>

        {!initialInstall && (
          <Link
            href="/admin/sistema"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-100 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
          >
            ← Volver al Panel Admin
          </Link>
        )}
      </header>

      {/* Stepper */}
      <nav aria-label="Pasos del instalador" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                active
                  ? 'border-emerald-500 bg-emerald-600 text-white shadow'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#313131] dark:bg-[#1f1f1f] dark:text-slate-200 dark:hover:bg-[#272727]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{s.id}. {s.title}</span>
            </button>
          );
        })}
      </nav>

      {/* Step Content */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">1. Diagnóstico del Proyecto</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Este instalador se mantiene sincronizado con el esquema de base de datos, tablas de respaldo y variables del proyecto.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
                <p className="text-xs font-bold uppercase text-slate-500">Versión de Esquema</p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{SCHEMA_VERSION}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
                <p className="text-xs font-bold uppercase text-slate-500">Tablas incluidas</p>
                <p className="mt-1 text-lg font-bold">{BACKUP_TABLES.length} tablas gestionadas</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
                <p className="text-xs font-bold uppercase text-slate-500">Variables en entorno actual</p>
                <p className="mt-1 text-lg font-bold">{configuredEnvKeys.length} configuradas</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="/api/installer/schema"
                download={`curileta-schema-${SCHEMA_VERSION}.sql`}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-600 px-5 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
              >
                <FileCode2 className="h-4 w-4" />
                Descargar SQL consolidado ({SCHEMA_VERSION}.sql)
              </a>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">2. Servidor de Base de Datos (Supabase / Postgres)</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Introduce las credenciales de tu proyecto Supabase destino y comprueba si todas las migraciones están aplicadas.
                </p>
              </div>
              <a
                href="/api/installer/schema"
                download={`curileta-schema-${SCHEMA_VERSION}.sql`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-100 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar SQL para nuevo servidor
              </a>
            </div>

            {renderFields('database')}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingConn}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Database className="h-4 w-4" />
                {testingConn ? 'Comprobando conexión…' : 'Probar conexión y comprobar tablas'}
              </button>
            </div>

            {connResult && (
              <div className={`rounded-2xl border p-4 text-xs ${connResult.ok ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30' : 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/30'}`}>
                {connResult.ok ? (
                  <div className="space-y-3">
                    <p className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Conexión correcta · {connResult.tablesReady}/{connResult.tablesTotal} tablas disponibles
                    </p>
                    <div className="grid gap-1.5 sm:grid-cols-3">
                      {connResult.tableChecks.map((t) => (
                        <div key={t.table} className="flex items-center gap-1.5">
                          {t.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <XCircle className="h-3.5 w-3.5 text-amber-500" />}
                          <span className="truncate font-mono">{t.table}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-300">
                    <XCircle className="h-4 w-4" />
                    {connResult.error || 'No se pudo conectar.'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">3. Dominio, Seguridad y Tareas Programadas</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Configura el dominio público y genera secretos criptográficos para cron jobs (backups cada 24h y YouTube sync).
              </p>
            </div>
            {renderFields('site')}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">4. Integraciones, Analítica y Afiliados</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Configura YouTube Data API v3, Cloudflare Turnstile, envío de correos y analítica opcional.
              </p>
            </div>
            {renderFields('integrations')}
            {renderFields('analytics')}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">5. Importar Backup de Base de Datos (.json)</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Sube un backup completo o incremental generado desde `/admin/sistema` para restaurar todos tus contenidos, vídeos, destinos, cartas y estadísticas.
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:border-emerald-500 dark:border-[#3d3d3d] dark:bg-[#181818]">
              <Upload className="h-7 w-7 text-emerald-500" />
              <span className="text-sm font-bold">Selecciona tu archivo curileta-backup-*.json</span>
              <span className="text-xs text-slate-500">Soporta backups completos e incrementales (24h)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleBackupFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            {backupError && <p className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{backupError}</p>}

            {backupPreview && (
              <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-50/50 p-5 dark:bg-emerald-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold">Tipo: {backupPreview.kind.toUpperCase()} · Esquema: {backupPreview.schemaVersion}</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">{backupPreview.totalRows} registros totales</span>
                </div>
                <div className="grid gap-1.5 text-xs sm:grid-cols-3">
                  {backupPreview.tables.map((t) => (
                    <div key={t.table} className="flex justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#181818]">
                      <span className="truncate font-mono">{t.table}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{t.rows}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleImportBackup}
                  disabled={importingBackup}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" />
                  {importingBackup ? 'Importando registros…' : 'Restaurar backup en la base de datos'}
                </button>
              </div>
            )}

            {importResult && (
              <div className={`rounded-2xl border p-4 text-xs ${importResult.success ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30' : 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/30'}`}>
                {importResult.success ? (
                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                    ¡Restauración completada! {importResult.restoredRows} registros importados correctamente.
                  </p>
                ) : (
                  <p className="font-bold text-rose-700 dark:text-rose-300">{importResult.error}</p>
                )}
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">6. Exportar .env.production y Desplegar</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Descarga tu archivo de variables o cópialo directamente en Vercel, Docker o tu servidor Node.js.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyEnvFile}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-100 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedEnv ? '¡Copiado!' : 'Copiar .env'}
                </button>
                <button
                  type="button"
                  onClick={downloadEnvFile}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar .env.production
                </button>
              </div>
            </div>

            <pre className="max-h-72 overflow-auto rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-emerald-300 dark:border-[#313131]">
              {envFileContent}
            </pre>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-300">
              <p className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <Globe className="h-4 w-4 text-emerald-500" />
                Pasos para desplegar en otro hosting:
              </p>
              <ol className="list-inside list-decimal space-y-1">
                <li>Ejecuta <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">node scripts/build-installer-package.mjs</code> para generar el paquete portátil con todo el proyecto y sus assets.</li>
                <li>Aplica el archivo SQL consolidado (<code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">curileta-schema-{SCHEMA_VERSION}.sql</code>) en tu nuevo Supabase.</li>
                <li>Importa tu backup <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">.json</code> desde el Paso 5 de este instalador.</li>
                <li>Copia el <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">.env.production</code> y ejecuta <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">npm ci && npm run build --workspace=web && npm run start --workspace=web</code>.</li>
              </ol>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-[#313131]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-full border border-slate-300 px-5 py-2 text-xs font-bold disabled:opacity-40 dark:border-[#3d3d3d]"
          >
            ← Anterior
          </button>
          <button
            type="button"
            disabled={step === 6}
            onClick={() => setStep((s) => Math.min(6, s + 1))}
            className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            Siguiente →
          </button>
        </div>
      </section>
    </div>
  );
}
