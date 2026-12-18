'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

export function InstallerUnlockGate() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/installer/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Código incorrecto.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo verificar el código.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center justify-center p-4">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-[#313131] dark:bg-[#1f1f1f]">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Verificación del Instalador
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Introduce el código <code className="text-xs">INSTALLER_SETUP_TOKEN</code> configurado en el servidor para desbloquear el asistente de instalación.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="password"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Código de instalación"
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-[#3d3d3d] dark:bg-[#141414] dark:text-white"
          />
          {error && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {loading ? 'Verificando…' : 'Desbloquear instalador'}
          </button>
        </form>
      </div>
    </div>
  );
}
