'use client';

import { useEffect, useState } from 'react';
import { Copy, Eye, EyeOff, KeyRound, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';

export function AdminGateManager() {
  const [gateEnabled, setGateEnabled] = useState(false);
  const [hasCode, setHasCode] = useState(false);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [revealedCode, setRevealedCode] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/gate', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setGateEnabled(Boolean(data.gateEnabled));
        setHasCode(Boolean(data.hasCode));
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

  async function revealCurrentCode() {
    setError('');
    try {
      const res = await fetch('/api/admin/gate?reveal=1', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo revelar el código.');
      setRevealedCode(data.revealedCode || '');
      if (!data.revealedCode) {
        setNotice('Aún no hay un código guardado. Pulsa «Generar nuevo código» o escribe uno.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo revelar el código.');
    }
  }

  async function saveGate(options: { nextEnabled: boolean; regenerate?: boolean; code?: string }) {
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/admin/gate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateEnabled: options.nextEnabled,
          regenerate: Boolean(options.regenerate),
          ...(options.code ? { newCode: options.code } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'No se pudo guardar.');

      setGateEnabled(Boolean(data.gateEnabled));
      setHasCode(Boolean(data.hasCode));
      if (data.plainCode) {
        setRevealedCode(data.plainCode);
        setCustomCode('');
      }
      setNotice(
        data.gateEnabled
          ? 'Puerta secreta activada: /admin devuelve 404 sin tu enlace secreto.'
          : 'Enmascaramiento desactivado: /admin vuelve a estar accesible directamente.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo actualizar la puerta secreta.');
    } finally {
      setSaving(false);
    }
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.curileta.com';
  const fullSecretUrl = revealedCode ? `${origin}/puerta/${revealedCode}` : '';

  function copyUrl() {
    if (!fullSecretUrl) return;
    void navigator.clipboard.writeText(fullSecretUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-xl font-bold">
            <KeyRound className="h-5 w-5 text-amber-500" />
            <span>Puerta Secreta (enmascarar /admin)</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Cuando está activa, cualquier visita directa a <code className="text-xs">/admin</code> sin tu enlace secreto recibe un <strong>404 Not Found</strong>.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            gateEnabled
              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'bg-slate-100 text-slate-700 dark:bg-[#272727] dark:text-slate-300'
          }`}
        >
          {gateEnabled ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
          {gateEnabled ? 'Enmascarado activo' : 'Desactivado'}
        </span>
      </div>

      {loading ? (
        <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-[#181818]" />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || !available}
              onClick={() => void saveGate({ nextEnabled: !gateEnabled })}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                gateEnabled
                  ? 'border border-slate-300 hover:bg-slate-100 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]'
                  : 'bg-emerald-700 text-white hover:bg-emerald-600'
              }`}
            >
              {gateEnabled ? 'Desactivar enmascaramiento' : 'Activar enmascaramiento'}
            </button>

            <button
              type="button"
              disabled={saving || !available}
              onClick={() => void saveGate({ nextEnabled: gateEnabled, regenerate: true })}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerar código secreto
            </button>

            {hasCode && (
              <button
                type="button"
                onClick={() => (revealedCode ? setRevealedCode('') : void revealCurrentCode())}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-100 dark:border-[#3d3d3d] dark:hover:bg-[#2a2a2a]"
              >
                {revealedCode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {revealedCode ? 'Ocultar código' : 'Recuperar / ver código actual'}
              </button>
            )}
          </div>

          {fullSecretUrl && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-50 p-4 dark:bg-amber-950/20">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Tu enlace secreto de acceso (guárdalo en favoritos o gestor de contraseñas):
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="flex-1 break-all rounded-lg bg-black/85 px-3 py-2 font-mono text-xs text-emerald-300">
                  {fullSecretUrl}
                </code>
                <button
                  type="button"
                  onClick={copyUrl}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? '¡Copiado!' : 'Copiar enlace'}
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
            <label className="min-w-[14rem] flex-1 space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>O define tu propio código personalizado (mín. 8 caracteres, letras/números/guiones):</span>
              <input
                type="text"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="mi-codigo-secreto-2026"
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none dark:border-[#3d3d3d] dark:bg-[#121212] dark:text-white"
              />
            </label>
            <button
              type="button"
              disabled={saving || customCode.trim().length < 8}
              onClick={() => void saveGate({ nextEnabled: gateEnabled, code: customCode.trim() })}
              className="min-h-10 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-40 dark:bg-white dark:text-slate-950"
            >
              Guardar código personalizado
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            <strong>Recuperación si olvidas el enlace:</strong> visita <code className="text-xs">/puerta/recuperar</code> con el correo del propietario (requiere Resend activo), o define la variable de respaldo <code className="text-xs">ADMIN_GATE_CODE</code> en Vercel.
          </p>
        </div>
      )}

      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
    </section>
  );
}
