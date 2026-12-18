'use client';

import { useState } from 'react';
import { KeyRound, MailCheck } from 'lucide-react';

export default function RecoverAdminGatePage() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setMessage('');
    try {
      const res = await fetch('/api/admin/gate/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || 'Si el correo corresponde al propietario, recibirás el enlace de acceso.');
    } catch {
      setMessage('No se pudo procesar la solicitud en este momento.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#121212] p-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-[#313131] bg-[#1f1f1f] p-7 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold">Recuperar puerta secreta</h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Introduce el correo electrónico del propietario para recibir el enlace privado de acceso al panel.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu-correo@ejemplo.com"
            className="min-h-11 w-full rounded-xl border border-[#3d3d3d] bg-[#141414] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {sending ? 'Enviando…' : 'Enviar enlace de acceso'}
          </button>
        </form>

        {message && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-950/40 p-3 text-xs font-medium text-emerald-200">
            <MailCheck className="h-4 w-4 shrink-0" />
            <span>{message}</span>
          </p>
        )}
      </div>
    </main>
  );
}
