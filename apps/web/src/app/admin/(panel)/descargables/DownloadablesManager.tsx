'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowCounterClockwise, Plus, Trash } from '@phosphor-icons/react';

interface DownloadableItem {
  id: string;
  slug: string;
  resource_kind: string;
  season_key: string;
  age_range: string;
  locale_scope: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  file_url: string;
  thumbnail_webp_url: string;
  dimensions: string;
  sort_order: number;
  is_featured: boolean;
  download_count: number;
  status: 'draft' | 'published' | 'archived';
  deleted_at: string | null;
}

const KINDS = [
  ['coloring_sheet', 'Lámina para colorear'],
  ['santa_letter', 'Carta Papá Noel'],
  ['reyes_letter', 'Carta Reyes Magos'],
  ['envelope', 'Sobre imprimible'],
  ['mask', 'Máscara recortable'],
  ['wallpaper_mobile', 'Fondo móvil (1080×1920)'],
  ['wallpaper_desktop', 'Fondo PC (1920×1080)'],
  ['wallpaper_tablet', 'Fondo tablet'],
  ['printable', 'Imprimible general'],
];

const SEASONS = [
  ['all', 'Todo el año'],
  ['christmas', 'Navidad'],
  ['reyes', 'Reyes'],
  ['new_year', 'Año Nuevo'],
  ['halloween', 'Halloween'],
  ['spring', 'Primavera'],
  ['summer', 'Verano'],
];

export function DownloadablesManager() {
  const [items, setItems] = useState<DownloadableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [editing, setEditing] = useState<Partial<DownloadableItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/downloadables?includeDeleted=${includeDeleted ? 'true' : 'false'}`);
      const data = (await res.json()) as { items?: DownloadableItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Error al cargar');
      setItems(data.items || []);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudieron cargar los descargables.');
    } finally {
      setLoading(false);
    }
  }, [includeDeleted]);

  useEffect(() => {
    void load();
  }, [load]);

  function startNew() {
    setEditing({
      slug: '',
      resource_kind: 'coloring_sheet',
      season_key: 'all',
      age_range: 'all',
      locale_scope: 'both',
      title: { es: '', en: '' },
      description: { es: '', en: '' },
      file_url: '',
      thumbnail_webp_url: '',
      dimensions: 'A4',
      sort_order: items.length,
      is_featured: false,
      status: 'draft',
    });
    setMessage('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || saving) return;
    if (editing.status === 'published' && !window.confirm('¿Confirmas publicar este descargable en la web pública?')) {
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/admin/downloadables', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar.');
      setMessage('Descargable guardado correctamente.');
      setEditing(null);
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function moveToTrash(id: string) {
    if (!window.confirm('¿Mover este descargable a la papelera?')) return;
    await fetch(`/api/admin/downloadables?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await load();
  }

  async function restore(id: string) {
    await fetch('/api/admin/downloadables', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Descargables unificados</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Láminas, cartas de Papá Noel y Reyes, sobres, máscaras y fondos (borrador, publicado, archivado y papelera).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => setIncludeDeleted(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Ver papelera</span>
          </label>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Plus size={16} weight="bold" />
            <span>Nuevo descargable</span>
          </button>
        </div>
      </div>

      {message ? (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          {message}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-2">
          {loading ? (
            <p className="text-sm text-slate-500">Cargando descargables…</p>
          ) : items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No hay descargables en esta vista.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-[#313131] dark:bg-[#1f1f1f]"
              >
                <button
                  type="button"
                  onClick={() => setEditing(item)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold">{item.title.es}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.deleted_at
                        ? 'bg-rose-100 text-rose-800'
                        : item.status === 'published'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                    }`}>
                      {item.deleted_at ? 'Papelera' : item.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.resource_kind} · {item.season_key} · {item.download_count} descargas
                  </p>
                </button>
                {item.deleted_at ? (
                  <button
                    type="button"
                    onClick={() => void restore(item.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold hover:bg-slate-100"
                  >
                    <ArrowCounterClockwise size={14} />
                    <span>Restaurar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void moveToTrash(item.id)}
                    aria-label="Mover a papelera"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash size={16} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {editing ? (
          <form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#313131] dark:bg-[#1f1f1f]">
            <h2 className="text-lg font-bold">{editing.id ? 'Editar descargable' : 'Crear descargable'}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-semibold">
                <span>Slug</span>
                <input
                  required
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Estado</span>
                <select
                  value={editing.status || 'draft'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as DownloadableItem['status'] })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                >
                  <option value="draft">Borrador</option>
                  <option value="published">Publicado</option>
                  <option value="archived">Archivado</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Tipo</span>
                <select
                  value={editing.resource_kind || 'coloring_sheet'}
                  onChange={(e) => setEditing({ ...editing, resource_kind: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                >
                  {KINDS.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Temporada</span>
                <select
                  value={editing.season_key || 'all'}
                  onChange={(e) => setEditing({ ...editing, season_key: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                >
                  {SEASONS.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Título ES</span>
                <input
                  required
                  value={editing.title?.es || ''}
                  onChange={(e) => setEditing({ ...editing, title: { es: e.target.value, en: editing.title?.en || '' } })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Título EN</span>
                <input
                  required
                  value={editing.title?.en || ''}
                  onChange={(e) => setEditing({ ...editing, title: { es: editing.title?.es || '', en: e.target.value } })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold sm:col-span-2">
                <span>URL del archivo (PDF / imagen)</span>
                <input
                  value={editing.file_url || ''}
                  onChange={(e) => setEditing({ ...editing, file_url: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold sm:col-span-2">
                <span>URL miniatura WebP</span>
                <input
                  value={editing.thumbnail_webp_url || ''}
                  onChange={(e) => setEditing({ ...editing, thumbnail_webp_url: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#414141] dark:bg-black/30"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
