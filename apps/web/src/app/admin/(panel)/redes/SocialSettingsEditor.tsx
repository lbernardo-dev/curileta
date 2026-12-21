'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, ExternalLink, Plus, Save, Share2, Trash2 } from 'lucide-react';
import { SocialNetworkIcon } from '@/components/SocialNetworkIcon';
import {
  SOCIAL_ICON_OPTIONS,
  type SiteSocialSettings,
  type SocialIconKey,
  type SocialProfileItem,
} from '@/lib/social-links';
import { SITE_URL } from '@/lib/site-identity';

interface ShareTarget {
  id: string;
  type: string;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  pathEs: string;
  pathEn: string;
}

interface ShareStat {
  channel: string;
  count: number;
}

interface SharedPath {
  path: string;
  count: number;
}

const fieldClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-[#414141] dark:bg-[#272727] dark:text-white';

export function SocialSettingsEditor() {
  const [settings, setSettings] = useState<SiteSocialSettings | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [shareStats, setShareStats] = useState<ShareStat[]>([]);
  const [topSharedPaths, setTopSharedPaths] = useState<SharedPath[]>([]);
  const [shareTargets, setShareTargets] = useState<ShareTarget[]>([]);
  const [hashtagDraft, setHashtagDraft] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newIconKey, setNewIconKey] = useState<SocialIconKey>('tiktok');
  const [newShowInLanding, setNewShowInLanding] = useState(true);
  const [newShowInFooter, setNewShowInFooter] = useState(true);
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [composerLocale, setComposerLocale] = useState<'es' | 'en'>('es');
  const [copiedPost, setCopiedPost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/social-links', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudo cargar la configuración de redes.');
        setSettings(result.settings as SiteSocialSettings);
        setStorageAvailable(Boolean(result.storageAvailable));
        setShareStats(Array.isArray(result.shareStats) ? result.shareStats : []);
        setTopSharedPaths(Array.isArray(result.topSharedPaths) ? result.topSharedPaths : []);
        const targets = Array.isArray(result.shareTargets) ? (result.shareTargets as ShareTarget[]) : [];
        setShareTargets(targets);
        if (targets[0]) setSelectedTargetId(targets[0].id);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'No se pudo cargar la configuración de redes.'))
      .finally(() => setLoading(false));
  }, []);

  function updateProfile(index: number, patch: Partial<SocialProfileItem>) {
    setSettings((current) => {
      if (!current) return current;
      return {
        ...current,
        profiles: current.profiles.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      };
    });
    setDirty(true);
    setMessage('');
  }

  function moveProfile(index: number, delta: -1 | 1) {
    setSettings((current) => {
      if (!current) return current;
      const target = index + delta;
      if (target < 0 || target >= current.profiles.length) return current;
      const next = [...current.profiles];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...current, profiles: next };
    });
    setDirty(true);
    setMessage('');
  }

  function removeProfile(index: number) {
    setSettings((current) => {
      if (!current) return current;
      return {
        ...current,
        profiles: current.profiles.filter((_, i) => i !== index),
      };
    });
    setDirty(true);
    setMessage('Perfil quitado. Pulsa «Guardar redes» para publicar el cambio.');
  }

  function addNewProfile() {
    if (!settings) return;
    const label = newLabel.trim();
    const url = newUrl.trim();
    if (!label) {
      setError('Escribe el nombre de la red social.');
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') throw new Error('protocol');
    } catch {
      setError('Introduce una URL válida que empiece por https://.');
      return;
    }
    if (settings.profiles.length >= 24) {
      setError('Has alcanzado el máximo de 24 perfiles sociales.');
      return;
    }
    const baseSlug = label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'red';
    const id = `${baseSlug}-${Date.now().toString(36)}`;
    setSettings({
      ...settings,
      profiles: [
        ...settings.profiles,
        {
          id,
          label,
          url,
          iconKey: newIconKey,
          enabled: true,
          showInLanding: newShowInLanding,
          showInFooter: newShowInFooter,
        },
      ],
    });
    setNewLabel('');
    setNewUrl('');
    setNewShowInLanding(true);
    setNewShowInFooter(true);
    setDirty(true);
    setError('');
    setMessage(`«${label}» añadida a la lista. Pulsa «Guardar redes» para publicarla en la web.`);
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/social-links', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar.');
      setDirty(false);
      setMessage('Redes sociales actualizadas dinámicamente en la landing y el pie de página.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  const activeTarget = useMemo(
    () => shareTargets.find((target) => target.id === selectedTargetId) || shareTargets[0],
    [shareTargets, selectedTargetId],
  );

  const generatedPost = useMemo(() => {
    if (!activeTarget || !settings) return '';
    const title = composerLocale === 'en' ? activeTarget.titleEn : activeTarget.titleEs;
    const desc = composerLocale === 'en' ? activeTarget.descEn : activeTarget.descEs;
    const url = `${SITE_URL}${composerLocale === 'en' ? activeTarget.pathEn : activeTarget.pathEs}?utm_source=social&utm_medium=admin_share`;
    const tags = settings.defaultHashtags.join(' ');
    return `${title}\n\n${desc}\n\n${url}\n\n${tags}`;
  }, [activeTarget, settings, composerLocale]);

  const encodedPost = encodeURIComponent(generatedPost);
  const encodedUrl = activeTarget
    ? encodeURIComponent(`${SITE_URL}${composerLocale === 'en' ? activeTarget.pathEn : activeTarget.pathEs}`)
    : '';
  const totalShares = shareStats.reduce((sum, item) => sum + item.count, 0);

  async function copyGeneratedPost() {
    try {
      await navigator.clipboard.writeText(generatedPost);
      setCopiedPost(true);
      setTimeout(() => setCopiedPost(false), 2000);
    } catch {
      setError('No se pudo copiar el texto al portapapeles.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Comunidad y difusión</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-900 dark:bg-[#272727] dark:text-emerald-200">
              <Share2 className="h-5 w-5" />
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Redes sociales dinámicas</h1>
          </div>
          <p className="mt-3 max-w-3xl text-base leading-6 text-slate-600 dark:text-slate-300">
            Añade cualquier nueva red social con su icono y enlace, reordénalas y decide en tiempo real cuáles aparecen en la landing principal y en el pie de página.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={!settings || !dirty || saving || !storageAvailable}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-base font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Guardando…' : 'Guardar redes'}
        </button>
      </header>

      <div aria-live="polite">
        {message && <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-300">{message}</p>}
        {error && <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>}
      </div>

      {!loading && !storageAvailable && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-[#272727] dark:text-amber-200">
          La tabla <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs dark:bg-[#181818]">site_social_links</code> aún no existe. Aplica la migración{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs dark:bg-[#181818]">20261221010000_book_overrides_and_social_links.sql</code> en Supabase para guardar cambios.
        </p>
      )}

      {loading || !settings ? (
        <div role="status" className="h-56 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#272727]" />
      ) : (
        <>
          {/* Añadir nueva red social */}
          <section className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900/50 dark:bg-[#1f1f1f] sm:p-6">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <Plus className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
                Añadir nueva red social
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Crea perfiles nuevos (TikTok, Threads, Spotify, Bluesky, canal de WhatsApp, Telegram, Discord, Podcast, etc.) y elige su icono oficial.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-sm font-semibold">Nombre visible</span>
                <input
                  className={fieldClass}
                  maxLength={60}
                  value={newLabel}
                  onChange={(event) => setNewLabel(event.target.value)}
                  placeholder="Ej. TikTok, Threads, Spotify…"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-semibold">Enlace del perfil (https://)</span>
                <input
                  type="url"
                  className={fieldClass}
                  value={newUrl}
                  onChange={(event) => setNewUrl(event.target.value)}
                  placeholder={SOCIAL_ICON_OPTIONS.find((item) => item.key === newIconKey)?.placeholder || 'https://...'}
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold">Icono de la red</span>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {SOCIAL_ICON_OPTIONS.map((option) => {
                  const selected = newIconKey === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setNewIconKey(option.key);
                        if (!newLabel.trim()) setNewLabel(option.label);
                      }}
                      aria-pressed={selected}
                      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-xs font-semibold transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-[#272727] dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-300'
                      }`}
                    >
                      <SocialNetworkIcon iconKey={option.key} size={20} />
                      <span className="max-w-full truncate text-xs">{option.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newShowInLanding}
                    onChange={(event) => setNewShowInLanding(event.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span>Publicar en la landing</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newShowInFooter}
                    onChange={(event) => setNewShowInFooter(event.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span>Mostrar en el pie</span>
                </label>
              </div>
              <button
                type="button"
                onClick={addNewProfile}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-700 bg-emerald-50 px-5 text-sm font-semibold text-emerald-950 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-400/70 dark:bg-[#272727] dark:text-emerald-200"
              >
                <Plus className="h-4 w-4" />
                Añadir a la lista
              </button>
            </div>
          </section>

          {/* Lista editable y reordenable de perfiles */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Perfiles publicados ({settings.profiles.length})</h2>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                El orden aquí es el mismo orden en la landing y el pie de página.
              </span>
            </div>

            {settings.profiles.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-[#414141] dark:text-slate-400">
                No hay perfiles añadidos aún. Usa el formulario superior para crear el primero.
              </p>
            ) : (
              <div className="space-y-3">
                {settings.profiles.map((profile, index) => (
                  <div key={profile.id} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#313131] dark:bg-[#181818]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-800 dark:border-[#414141] dark:bg-[#272727] dark:text-white">
                          <SocialNetworkIcon iconKey={profile.iconKey} size={20} />
                        </span>
                        <span className="text-sm font-bold">{profile.label}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveProfile(index, -1)}
                          aria-label={`Subir ${profile.label}`}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-200/70 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#272727]"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={index === settings.profiles.length - 1}
                          onClick={() => moveProfile(index, 1)}
                          aria-label={`Bajar ${profile.label}`}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-200/70 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#272727]"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <a
                          href={profile.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir ${profile.label}`}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-[#272727]"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => removeProfile(index)}
                          aria-label={`Eliminar ${profile.label}`}
                          className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-[12rem_11rem_1fr]">
                      <input
                        className={fieldClass}
                        maxLength={60}
                        value={profile.label}
                        aria-label={`Nombre de ${profile.label}`}
                        onChange={(event) => updateProfile(index, { label: event.target.value })}
                      />
                      <select
                        className={fieldClass}
                        value={profile.iconKey}
                        aria-label={`Icono de ${profile.label}`}
                        onChange={(event) => updateProfile(index, { iconKey: event.target.value as SocialIconKey })}
                      >
                        {SOCIAL_ICON_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>{opt.label}</option>
                        ))}
                      </select>
                      <input
                        type="url"
                        className={fieldClass}
                        value={profile.url}
                        aria-label={`URL de ${profile.label}`}
                        onChange={(event) => updateProfile(index, { url: event.target.value })}
                      />
                    </div>

                    <div className="flex flex-wrap gap-5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={profile.enabled}
                          onChange={(event) => updateProfile(index, { enabled: event.target.checked })}
                          className="h-4 w-4 accent-emerald-700"
                        />
                        Activa
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={profile.showInLanding}
                          onChange={(event) => updateProfile(index, { showInLanding: event.target.checked })}
                          className="h-4 w-4 accent-emerald-700"
                        />
                        Publicar en la landing
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={profile.showInFooter}
                          onChange={(event) => updateProfile(index, { showInFooter: event.target.checked })}
                          className="h-4 w-4 accent-emerald-700"
                        />
                        Mostrar en el pie
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Hashtags & intro copy */}
            <div className="grid gap-5 border-t border-slate-200 pt-5 dark:border-[#313131] lg:grid-cols-2">
              <div className="space-y-2">
                <span className="block text-sm font-semibold">Hashtags por defecto</span>
                <div className="flex flex-wrap gap-2">
                  {settings.defaultHashtags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-[#272727] dark:text-emerald-200">
                      {tag}
                      <button
                        type="button"
                        onClick={() => {
                          setSettings({ ...settings, defaultHashtags: settings.defaultHashtags.filter((item) => item !== tag) });
                          setDirty(true);
                        }}
                        aria-label={`Quitar ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    className={fieldClass}
                    value={hashtagDraft}
                    onChange={(event) => setHashtagDraft(event.target.value)}
                    placeholder="#LecturaInfantil"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const raw = hashtagDraft.trim();
                      if (!raw) return;
                      const formatted = raw.startsWith('#') ? raw : `#${raw.replace(/\s+/g, '')}`;
                      if (settings.defaultHashtags.includes(formatted)) return;
                      setSettings({ ...settings, defaultHashtags: [...settings.defaultHashtags, formatted].slice(0, 12) });
                      setHashtagDraft('');
                      setDirty(true);
                    }}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-emerald-700 px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
                  >
                    Añadir
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold">Descripción general para compartir (ES)</span>
                  <textarea
                    className={`${fieldClass} min-h-20 resize-y`}
                    maxLength={400}
                    value={settings.shareIntroEs}
                    onChange={(event) => {
                      setSettings({ ...settings, shareIntroEs: event.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold">Default share intro (EN)</span>
                  <textarea
                    className={`${fieldClass} min-h-20 resize-y`}
                    maxLength={400}
                    value={settings.shareIntroEn}
                    onChange={(event) => {
                      setSettings({ ...settings, shareIntroEn: event.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Generador rápido de publicaciones */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Generador rápido de publicaciones</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Elige cualquier libro, juego, personaje o vídeo y obtén un texto con enlace UTM listo para compartir.
                </p>
              </div>
              <div className="flex gap-2">
                {(['es', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setComposerLocale(lang)}
                    className={`min-h-9 rounded-full px-3.5 text-xs font-bold uppercase ${composerLocale === lang ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-700 dark:bg-[#272727] dark:text-slate-200'}`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <select
              value={selectedTargetId}
              onChange={(event) => setSelectedTargetId(event.target.value)}
              aria-label="Seleccionar contenido para difundir"
              className={fieldClass}
            >
              {shareTargets.map((target) => (
                <option key={target.id} value={target.id}>
                  [{target.type}] {composerLocale === 'en' ? target.titleEn : target.titleEs}
                </option>
              ))}
            </select>

            <textarea readOnly value={generatedPost} className={`${fieldClass} min-h-36 font-mono text-xs leading-5`} />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyGeneratedPost}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-emerald-800 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {copiedPost ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedPost ? 'Texto copiado' : 'Copiar publicación'}
              </button>
              <a href={`https://wa.me/?text=${encodedPost}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]">WhatsApp</a>
              <a href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedPost}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]">Telegram</a>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]">Facebook</a>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]">LinkedIn</a>
              <a href={`https://twitter.com/intent/tweet?text=${encodedPost}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-xs font-semibold hover:bg-slate-100 dark:border-[#414141] dark:hover:bg-[#272727]">X</a>
            </div>
          </section>

          {/* Estadísticas reales de compartidos */}
          <section className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Compartidos por canal</h2>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-[#272727] dark:text-emerald-200">{totalShares} total</span>
              </div>
              {shareStats.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Aún no se han registrado clics en botones de compartir.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {shareStats.map((item) => (
                    <li key={item.channel} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-[#181818]">
                      <span className="font-semibold uppercase">{item.channel}</span>
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">{item.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f] sm:p-6">
              <h2 className="text-lg font-bold">Contenidos más compartidos</h2>
              {topSharedPaths.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Los contenidos más compartidos aparecerán aquí.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {topSharedPaths.map((item) => (
                    <li key={item.path} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-[#181818]">
                      <span className="truncate font-medium">{item.path}</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-300">{item.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  );
}
