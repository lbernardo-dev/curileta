'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';

interface MfaFactor {
  id: string;
  friendlyName: string;
  status: string;
  createdAt: string;
}

export function AdminMfaManager() {
  const [enabled, setEnabled] = useState(false);
  const [factors, setFactors] = useState<MfaFactor[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [pendingFactorId, setPendingFactorId] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function refreshMfa() {
    try {
      const res = await fetch('/api/admin/auth/mfa', { cache: 'no-store' });
      const data = await res.json();
      setEnabled(Boolean(data.enabled));
      setFactors(Array.isArray(data.factors) ? data.factors : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth/mfa', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setEnabled(Boolean(data.enabled));
        setFactors(Array.isArray(data.factors) ? data.factors : []);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function startEnroll() {
    setEnrolling(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/auth/mfa/enroll', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar la configuración 2FA.');
      setQrCode(data.qrCode);
      setSecret(data.secret);
      setPendingFactorId(data.factorId);
      setVerifyCode('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar 2FA.');
    } finally {
      setEnrolling(false);
    }
  }

  async function confirmEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingFactorId || verifyCode.length !== 6) return;
    setVerifying(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ factorId: pendingFactorId, code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Código incorrecto.');
      setQrCode('');
      setSecret('');
      setPendingFactorId('');
      setVerifyCode('');
      setNotice('Doble factor (2FA) activado correctamente en tu cuenta.');
      await refreshMfa();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo verificar el código.');
    } finally {
      setVerifying(false);
    }
  }

  async function removeFactor(factorId: string) {
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/auth/mfa', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ factorId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo desactivar el factor.');
      setNotice('Doble factor desactivado.');
      await refreshMfa();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo desactivar el factor.');
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-xl font-bold">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <span>Doble Factor de Autenticación (2FA · TOTP)</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Protege tu cuenta administrativa y el acceso al Instalador Web con códigos temporales de 6 dígitos (Google Authenticator, 1Password, Apple Passwords).
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            enabled
              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
          }`}
        >
          {enabled ? <CheckCircle2 className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
          {enabled ? '2FA Activo' : 'Pendiente de activar'}
        </span>
      </div>

      {loading ? (
        <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-[#181818]" />
      ) : (
        <div className="space-y-4">
          {!enabled && !qrCode && (
            <button
              type="button"
              disabled={enrolling}
              onClick={() => void startEnroll()}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {enrolling ? 'Generando código QR…' : 'Configurar doble factor (2FA)'}
            </button>
          )}

          {qrCode && (
            <form onSubmit={confirmEnroll} className="grid gap-5 rounded-2xl border border-emerald-500/30 bg-emerald-50/40 p-5 dark:bg-emerald-950/20 sm:grid-cols-[12rem_1fr]">
              <div className="flex items-center justify-center rounded-xl bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrCode} alt="Código QR para app autenticadora" className="h-40 w-40" />
              </div>
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  1. Escanea este QR con tu app autenticadora (o introduce la clave manual):
                </p>
                <code className="block break-all rounded-lg bg-black/80 px-3 py-2 font-mono text-xs text-amber-300">
                  {secret}
                </code>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  2. Escribe el código de 6 dígitos que muestra la app para confirmar:
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="min-h-10 w-36 rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-lg font-bold tracking-widest text-slate-900 dark:border-[#3d3d3d] dark:bg-[#121212] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={verifying || verifyCode.length !== 6}
                    className="min-h-10 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {verifying ? 'Verificando…' : 'Activar 2FA'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {factors.filter((f) => f.status === 'verified').length > 0 && (
            <ul className="space-y-2">
              {factors
                .filter((f) => f.status === 'verified')
                .map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-[#313131] dark:bg-[#181818]">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{f.friendlyName}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Activo desde {new Date(f.createdAt).toLocaleDateString('es-ES')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeFactor(f.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Desactivar
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}

      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
    </section>
  );
}
