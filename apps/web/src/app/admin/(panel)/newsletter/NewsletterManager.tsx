'use client';

import { useEffect, useState } from 'react';
import { Mail, Plus, Save, Send, Trash2 } from 'lucide-react';
import {
  CAMPAIGN_KIND_LABELS,
  type NewsletterCampaign,
  type NewsletterCampaignKind,
  type NewsletterCampaignLocale,
  type NewsletterFrequency,
  type NewsletterProviderMode,
  type NewsletterSettings,
} from '@/lib/newsletter/types';

interface Subscriber {
  id: string;
  email: string;
  locale: 'es' | 'en';
  status: 'pending' | 'confirmed' | 'unsubscribed';
  adult_confirmed: boolean;
  consent_version: string;
  confirmed_at: string | null;
  unsubscribed_at: string | null;
  created_at: string;
}

interface AdminNewsletterPayload {
  available: boolean;
  settings: NewsletterSettings;
  availability: { resendReady: boolean; brevoReady: boolean; envPreferred: 'resend' | 'brevo' | null };
  activeProvider: 'resend' | 'brevo' | null;
  counts: { confirmed: number; pending: number; unsubscribed: number };
  subscribers: Subscriber[];
  campaigns: NewsletterCampaign[];
}

const fieldClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-[#414141] dark:bg-[#272727] dark:text-white';

const emptyDraft = () => ({
  id: '',
  kind: 'story' as NewsletterCampaignKind,
  locale: 'es' as NewsletterCampaignLocale,
  subjectEs: '',
  subjectEn: '',
  preheaderEs: '',
  preheaderEn: '',
  titleEs: '',
  titleEn: '',
  bodyEs: '',
  bodyEn: '',
  ctaLabelEs: 'Leer en la web',
  ctaLabelEn: 'Read online',
  ctaUrl: 'https://www.curileta.com/es',
  imageUrl: '',
  scheduledAt: '',
});

export function NewsletterManager() {
  const [data, setData] = useState<AdminNewsletterPayload | null>(null);
  const [settings, setSettings] = useState<NewsletterSettings | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [testEmail, setTestEmail] = useState('');
  const [testLocale, setTestLocale] = useState<'es' | 'en'>('es');
  const [subFilter, setSubFilter] = useState<'all' | 'confirmed' | 'pending' | 'unsubscribed'>('all');
  const [subQuery, setSubQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function reload() {
    const response = await fetch('/api/admin/newsletter', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudo cargar el newsletter.');
    setData(result as AdminNewsletterPayload);
    setSettings(result.settings as NewsletterSettings);
  }

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/newsletter', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudo cargar el newsletter.');
        if (cancelled) return;
        setData(result as AdminNewsletterPayload);
        setSettings(result.settings as NewsletterSettings);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'No se pudo cargar el newsletter.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveSettings() {
    if (!settings) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/newsletter', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar.');
      setMessage('Configuración del boletín y proveedor guardada.');
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  }

  async function runAction(payload: Record<string, unknown>, okMessage: string) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'La operación falló.');
      const extra = result.failoverNote
        ? ` ${result.failoverNote}`
        : result.failoverFrom && result.provider
          ? ` (conmutó de ${String(result.failoverFrom).toUpperCase()} a ${String(result.provider).toUpperCase()})`
          : result.provider
            ? ` (vía ${String(result.provider).toUpperCase()})`
            : '';
      setMessage(`${okMessage}${extra}`);
      await reload();
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La operación falló.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  function exportSubscribersCsv() {
    const rows = filteredSubscribers;
    const escapeCell = (value: unknown) => {
      const str = String(value ?? '');
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const header = ['Email', 'Idioma', 'Estado', 'Adulto confirmado', 'Versión consentimiento', 'Confirmado el', 'Alta el'];
    const csv = [
      header,
      ...rows.map((s) => [s.email, s.locale, s.status, s.adult_confirmed ? 'Sí' : 'No', s.consent_version, s.confirmed_at || '', s.created_at]),
    ]
      .map((row) => row.map(escapeCell).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `curileta-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const filteredSubscribers = (data?.subscribers || []).filter((sub) => {
    if (subFilter !== 'all' && sub.status !== subFilter) return false;
    const q = subQuery.trim().toLowerCase();
    return !q || sub.email.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Comunidad y correo familiar</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-900 dark:bg-[#272727] dark:text-emerald-200">
            <Mail className="h-5 w-5" />
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Newsletter (COPPA y RGPD)</h1>
        </div>
        <p className="mt-3 max-w-3xl text-base leading-6 text-slate-600 dark:text-slate-300">
          Configura el proveedor intercambiable (Resend o Brevo), gestiona altas con doble confirmación solo para adultos y programa historias, cartas o postales.
        </p>
      </header>

      <div aria-live="polite">
        {message && <p role="status" className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">{message}</p>}
        {error && <p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>}
      </div>

      {loading || !data || !settings ? (
        <div role="status" className="h-56 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#272727]" />
      ) : (
        <>
          {!data.available && (
            <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-[#272727] dark:text-amber-200">
              Aplica la migración SQL <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs dark:bg-[#181818]">20261221020000_newsletter_system.sql</code> en Supabase para activar tablas y envíos.
            </p>
          )}

          {/* Resumen de estado */}
          <section className="grid gap-4 sm:grid-cols-4">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f]">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Confirmados</p>
              <p className="mt-2 text-3xl font-bold text-emerald-800 dark:text-emerald-300">{data.counts.confirmed}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f]">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Pendientes doble opt-in</p>
              <p className="mt-2 text-3xl font-bold text-amber-600 dark:text-amber-300">{data.counts.pending}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f]">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Bajas</p>
              <p className="mt-2 text-3xl font-bold text-slate-600 dark:text-slate-300">{data.counts.unsubscribed}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f]">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Proveedor activo</p>
              <p className="mt-2 text-lg font-bold uppercase text-emerald-800 dark:text-emerald-300">
                {data.activeProvider || 'Sin claves'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Resend: {data.availability.resendReady ? 'OK' : 'falta'} · Brevo: {data.availability.brevoReady ? 'OK' : 'falta'}
              </p>
            </article>
          </section>

          {/* Configuración del proveedor */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Configuración y proveedor intercambiable</h2>
              <button
                type="button"
                onClick={saveSettings}
                disabled={busy || !data.available}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" /> Guardar ajustes
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold dark:border-[#313131] dark:bg-[#181818]">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })}
                  className="h-4 w-4 accent-emerald-700"
                />
                <span>Activar suscripción en la web</span>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Proveedor</span>
                <select
                  className={fieldClass}
                  value={settings.provider}
                  onChange={(event) => setSettings({ ...settings, provider: event.target.value as NewsletterProviderMode })}
                >
                  <option value="auto">Automático con conmutación (Resend → Brevo al límite)</option>
                  <option value="resend">Solo Resend (hasta 100 día / sin píxeles)</option>
                  <option value="brevo">Solo Brevo (hasta 300 día / rastreo anónimo)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Cadencia editorial</span>
                <select
                  className={fieldClass}
                  value={settings.frequency}
                  onChange={(event) => setSettings({ ...settings, frequency: event.target.value as NewsletterFrequency })}
                >
                  <option value="weekly">Semanal</option>
                  <option value="biweekly">Quincenal</option>
                  <option value="eventual">Eventual (cuando haya historia)</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-semibold">Nombre remitente</span>
                <input
                  className={fieldClass}
                  value={settings.senderName}
                  onChange={(event) => setSettings({ ...settings, senderName: event.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-semibold">Reply-To (opcional)</span>
                <input
                  type="email"
                  className={fieldClass}
                  value={settings.replyToEmail}
                  placeholder="lasaventurasdecurileta@gmail.com"
                  onChange={(event) => setSettings({ ...settings, replyToEmail: event.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-semibold">Nota legal al pie (ES)</span>
                <textarea
                  className={`${fieldClass} min-h-20 resize-y`}
                  value={settings.footerNoteEs}
                  onChange={(event) => setSettings({ ...settings, footerNoteEs: event.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-semibold">Legal footer note (EN)</span>
                <textarea
                  className={`${fieldClass} min-h-20 resize-y`}
                  value={settings.footerNoteEn}
                  onChange={(event) => setSettings({ ...settings, footerNoteEn: event.target.value })}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
              <label className="min-w-56 flex-1 space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Vista previa de bienvenida ilustrada
                </span>
                <input
                  type="email"
                  className={fieldClass}
                  value={testEmail}
                  placeholder="tu-correo@ejemplo.com"
                  onChange={(event) => setTestEmail(event.target.value)}
                />
              </label>
              <select
                className={`${fieldClass} w-28`}
                value={testLocale}
                onChange={(event) => setTestLocale(event.target.value === 'en' ? 'en' : 'es')}
                aria-label="Idioma de prueba"
              >
                <option value="es">ES</option>
                <option value="en">EN</option>
              </select>
              <button
                type="button"
                disabled={busy || !testEmail.trim()}
                onClick={() => runAction(
                  { action: 'send_welcome_test', testEmail, testLocale },
                  'Correo de bienvenida de prueba enviado.',
                )}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-700 px-5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
              >
                <Send className="h-4 w-4" /> Enviar prueba de bienvenida
              </button>
            </div>
          </section>

          {/* Redactar y programar campaña */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{draft.id ? 'Editar campaña' : 'Nueva historia, carta o postal'}</h2>
              {draft.id && (
                <button type="button" onClick={() => setDraft(emptyDraft())} className="text-xs font-semibold text-slate-600 underline dark:text-slate-300">
                  Crear nueva en su lugar
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500">Formato</span>
                <select className={fieldClass} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as NewsletterCampaignKind })}>
                  {Object.entries(CAMPAIGN_KIND_LABELS).map(([k, labels]) => (
                    <option key={k} value={k}>{labels.es}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500">Audiencia</span>
                <select className={fieldClass} value={draft.locale} onChange={(e) => setDraft({ ...draft, locale: e.target.value as NewsletterCampaignLocale })}>
                  <option value="both">Todos (ES y EN según preferencia)</option>
                  <option value="es">Solo Español</option>
                  <option value="en">Solo English</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase text-slate-500">Programar envío (opcional)</span>
                <input
                  type="datetime-local"
                  className={fieldClass}
                  value={draft.scheduledAt}
                  onChange={(e) => setDraft({ ...draft, scheduledAt: e.target.value })}
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <input className={fieldClass} value={draft.subjectEs} onChange={(e) => setDraft({ ...draft, subjectEs: e.target.value })} placeholder="Asunto correo (ES)" />
              <input className={fieldClass} value={draft.subjectEn} onChange={(e) => setDraft({ ...draft, subjectEn: e.target.value })} placeholder="Email subject (EN)" />
              <input className={fieldClass} value={draft.titleEs} onChange={(e) => setDraft({ ...draft, titleEs: e.target.value })} placeholder="Título interior (ES)" />
              <input className={fieldClass} value={draft.titleEn} onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })} placeholder="Inner title (EN)" />
              <textarea className={`${fieldClass} min-h-36 resize-y`} value={draft.bodyEs} onChange={(e) => setDraft({ ...draft, bodyEs: e.target.value })} placeholder="Historia, carta o postal (ES)..." />
              <textarea className={`${fieldClass} min-h-36 resize-y`} value={draft.bodyEn} onChange={(e) => setDraft({ ...draft, bodyEn: e.target.value })} placeholder="Story, letter or postcard (EN)..." />
              <input className={fieldClass} value={draft.ctaLabelEs} onChange={(e) => setDraft({ ...draft, ctaLabelEs: e.target.value })} placeholder="Texto botón (ES)" />
              <input className={fieldClass} value={draft.ctaLabelEn} onChange={(e) => setDraft({ ...draft, ctaLabelEn: e.target.value })} placeholder="Button text (EN)" />
              <input type="url" className={fieldClass} value={draft.ctaUrl} onChange={(e) => setDraft({ ...draft, ctaUrl: e.target.value })} placeholder="Enlace botón (https://...)" />
              <input type="url" className={fieldClass} value={draft.imageUrl} onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })} placeholder="URL imagen cabecera opcional (https://...)" />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy || !data.available}
                onClick={async () => {
                  const res = await runAction({ action: 'save_campaign', ...draft }, draft.scheduledAt ? 'Campaña programada.' : 'Borrador guardado.');
                  if (res?.id) setDraft((current) => ({ ...current, id: String(res.id) }));
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {draft.scheduledAt ? 'Guardar y programar' : 'Guardar borrador'}
              </button>
            </div>
          </section>

          {/* Historial de campañas */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Campañas ({data.campaigns.length})</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Tu email para pruebas"
                  className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-[#414141] dark:bg-[#272727] dark:text-white"
                />
                <select value={testLocale} onChange={(e) => setTestLocale(e.target.value === 'en' ? 'en' : 'es')} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-[#414141] dark:bg-[#272727] dark:text-white">
                  <option value="es">ES</option>
                  <option value="en">EN</option>
                </select>
              </div>
            </div>

            {data.campaigns.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Todavía no hay campañas creadas.</p>
            ) : (
              <ul className="space-y-3">
                {data.campaigns.map((camp) => (
                  <li key={camp.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-[#313131] sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase text-amber-600 dark:text-amber-300">
                        {CAMPAIGN_KIND_LABELS[camp.kind].es} · {camp.status} · {camp.locale.toUpperCase()}
                      </p>
                      <p className="truncate text-base font-bold">{camp.subjectEs || camp.subjectEn}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {camp.scheduledAt ? `Programada: ${new Date(camp.scheduledAt).toLocaleString('es-ES')} · ` : ''}
                        {camp.sentAt ? `Enviada: ${new Date(camp.sentAt).toLocaleString('es-ES')} · ${camp.sentCount} ok / ${camp.failedCount} error` : 'Pendiente de envío'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {camp.status !== 'sent' && camp.status !== 'sending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDraft({
                              id: camp.id,
                              kind: camp.kind,
                              locale: camp.locale,
                              subjectEs: camp.subjectEs,
                              subjectEn: camp.subjectEn,
                              preheaderEs: camp.preheaderEs,
                              preheaderEn: camp.preheaderEn,
                              titleEs: camp.titleEs,
                              titleEn: camp.titleEn,
                              bodyEs: camp.bodyEs,
                              bodyEn: camp.bodyEn,
                              ctaLabelEs: camp.ctaLabelEs,
                              ctaLabelEn: camp.ctaLabelEn,
                              ctaUrl: camp.ctaUrl,
                              imageUrl: camp.imageUrl,
                              scheduledAt: camp.scheduledAt ? camp.scheduledAt.slice(0, 16) : '',
                            })}
                            className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={!testEmail || busy}
                            onClick={() => runAction({ action: 'send_test', id: camp.id, testEmail, testLocale }, 'Correo de prueba enviado.')}
                            className="min-h-9 rounded-lg border border-amber-400 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-40 dark:text-amber-300 dark:hover:bg-[#272727]"
                          >
                            Prueba
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (window.confirm(`¿Enviar «${camp.subjectEs || camp.subjectEn}» a todos los suscriptores confirmados?`)) {
                                void runAction({ action: 'send_campaign', id: camp.id }, 'Campaña enviada.');
                              }
                            }}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-emerald-800 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Send className="h-3.5 w-3.5" /> Enviar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => runAction({ action: 'delete_campaign', id: camp.id }, 'Campaña eliminada.')}
                            className="inline-flex min-h-9 items-center rounded-lg border border-rose-300 px-2.5 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                            aria-label="Eliminar campaña"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Suscriptores */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Suscriptores ({filteredSubscribers.length})</h2>
              <button
                type="button"
                onClick={exportSubscribersCsv}
                disabled={filteredSubscribers.length === 0}
                className="inline-flex min-h-10 items-center rounded-full border border-emerald-700 px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
              >
                Exportar CSV
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
              <input
                type="search"
                value={subQuery}
                onChange={(e) => setSubQuery(e.target.value)}
                placeholder="Buscar correo…"
                className={fieldClass}
              />
              <select value={subFilter} onChange={(e) => setSubFilter(e.target.value as typeof subFilter)} className={fieldClass}>
                <option value="all">Todos</option>
                <option value="confirmed">Confirmados</option>
                <option value="pending">Pendientes</option>
                <option value="unsubscribed">Dados de baja</option>
              </select>
            </div>

            {filteredSubscribers.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No hay suscriptores para este filtro.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[38rem] text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#313131]">
                    <tr>
                      <th className="py-2 pr-3">Correo</th>
                      <th className="py-2 pr-3">Idioma</th>
                      <th className="py-2 pr-3">Estado</th>
                      <th className="py-2 pr-3">Alta</th>
                      <th className="py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#313131]">
                    {filteredSubscribers.map((sub) => (
                      <tr key={sub.id}>
                        <td className="py-2.5 pr-3 font-medium">{sub.email}</td>
                        <td className="py-2.5 pr-3 uppercase">{sub.locale}</td>
                        <td className="py-2.5 pr-3">{sub.status === 'confirmed' ? 'Confirmado' : sub.status === 'pending' ? 'Pendiente' : 'Baja'}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">{new Date(sub.created_at).toLocaleDateString('es-ES')}</td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex gap-2">
                            {sub.status !== 'unsubscribed' && (
                              <button
                                type="button"
                                onClick={() => runAction({ action: 'unsubscribe_subscriber', id: sub.id }, 'Suscriptor dado de baja.')}
                                className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-300"
                              >
                                Dar de baja
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`¿Eliminar definitivamente ${sub.email} (derecho de supresión RGPD)?`)) {
                                  void runAction({ action: 'delete_subscriber', id: sub.id }, 'Registro eliminado.');
                                }
                              }}
                              className="text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300"
                            >
                              Borrar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
