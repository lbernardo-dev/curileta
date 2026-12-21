'use client';

import { useState } from 'react';
import { BookOpen, ExternalLink, ImagePlus, Plus, RotateCcw, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { ContentImage } from '@/components/ContentImage';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import type { BookAPlusPanelOverride, CanonicalBookOverride } from '@/lib/book-catalog';

export interface CanonicalBookSummary {
  id: string;
  slug: string;
  title: { es: string; en: string };
  subtitle: { es: string; en: string };
  description: { es: string; en: string };
  author: string;
  publisher: string;
  ageRange: string;
  pageCount?: number;
  publicationDate: string;
  publicationStatus: 'published' | 'coming-soon';
  isbn: string[];
  languages: string[];
  format: { es: string; en: string };
  badge: { es: string; en: string };
  purchaseLinks: Array<{ storeName: string; url: string }>;
  coverImage: { url: string; alt: { es: string; en?: string } };
  defaultBackCover?: { src: string; width: number; height: number; alt: { es: string; en: string } };
  defaultAPlusPanels?: ReadonlyArray<{ src: string; width: number; height: number; title: { es: string; en: string }; alt: { es: string; en: string } }>;
}

const fieldClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-[#414141] dark:bg-[#272727] dark:text-white';

interface Props {
  books: CanonicalBookSummary[];
  overrides: Record<string, CanonicalBookOverride>;
  overridesColumnAvailable: boolean;
  onChange: (nextOverrides: Record<string, CanonicalBookOverride>) => void;
  onUploadingChange: (uploading: boolean) => void;
}

export function CanonicalBookEditor({
  books,
  overrides,
  overridesColumnAvailable,
  onChange,
  onUploadingChange,
}: Props) {
  const [selectedSlug, setSelectedSlug] = useState<string>(books[0]?.slug || '');
  const [isbnDraft, setIsbnDraft] = useState('');
  const [langDraft, setLangDraft] = useState('');
  const [uploadingCount, setUploadingCount] = useState(0);

  const selectedBook = books.find((book) => book.slug === selectedSlug) || books[0];
  if (!selectedBook) return null;

  const current: CanonicalBookOverride = overrides[selectedBook.slug] || {};

  function trackUploading(busy: boolean) {
    setUploadingCount((prev) => {
      const next = Math.max(0, prev + (busy ? 1 : -1));
      onUploadingChange(next > 0);
      return next;
    });
  }

  function patch(partial: Partial<CanonicalBookOverride>) {
    onChange({
      ...overrides,
      [selectedBook.slug]: {
        ...current,
        ...partial,
      },
    });
  }

  function effectiveTitle(lang: 'es' | 'en') {
    return current.title?.[lang] ?? selectedBook.title[lang] ?? '';
  }
  function effectiveSubtitle(lang: 'es' | 'en') {
    return current.subtitle?.[lang] ?? selectedBook.subtitle[lang] ?? '';
  }
  function effectiveDescription(lang: 'es' | 'en') {
    return current.description?.[lang] ?? selectedBook.description[lang] ?? '';
  }
  function effectiveFormat(lang: 'es' | 'en') {
    return current.format?.[lang] ?? selectedBook.format[lang] ?? '';
  }
  function effectiveBadge(lang: 'es' | 'en') {
    return current.badge?.[lang] ?? selectedBook.badge[lang] ?? '';
  }
  const effectiveIsbns = current.isbn ?? selectedBook.isbn ?? [];
  const effectiveLanguages = current.languages ?? selectedBook.languages ?? ['Español'];
  const effectivePurchaseLinks = current.purchaseLinks ?? selectedBook.purchaseLinks ?? [];
  const effectiveCoverUrl = current.coverImageUrl || selectedBook.coverImage.url;
  const effectiveCoverAltEs = current.coverImageAlt?.es ?? selectedBook.coverImage.alt.es ?? '';
  const effectiveCoverAltEn = current.coverImageAlt?.en ?? selectedBook.coverImage.alt.en ?? '';
  const effectiveBackCoverUrl = current.backCoverImageUrl || selectedBook.defaultBackCover?.src || '';
  const effectiveBackCoverAltEs = current.backCoverImageAlt?.es ?? selectedBook.defaultBackCover?.alt.es ?? '';
  const effectiveBackCoverAltEn = current.backCoverImageAlt?.en ?? selectedBook.defaultBackCover?.alt.en ?? '';

  const effectiveAPlus: BookAPlusPanelOverride[] = current.aPlusPanels && current.aPlusPanels.length > 0
    ? current.aPlusPanels
    : (selectedBook.defaultAPlusPanels || []).map((panel, index) => ({
        id: `default-${index + 1}`,
        src: panel.src,
        width: panel.width,
        height: panel.height,
        title: { es: panel.title.es, en: panel.title.en },
        alt: { es: panel.alt.es, en: panel.alt.en },
      }));

  function updateAPlusPanel(index: number, updater: (panel: BookAPlusPanelOverride) => BookAPlusPanelOverride) {
    const next = effectiveAPlus.map((panel, i) => (i === index ? updater(panel) : panel));
    patch({ aPlusPanels: next });
  }

  function moveAPlusPanel(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= effectiveAPlus.length) return;
    const next = [...effectiveAPlus];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    patch({ aPlusPanels: next });
  }

  function removeAPlusPanel(index: number) {
    const next = effectiveAPlus.filter((_, i) => i !== index);
    patch({ aPlusPanels: next });
  }

  function addAPlusPanel() {
    patch({
      aPlusPanels: [
        ...effectiveAPlus,
        {
          id: `aplus-${Date.now()}`,
          src: '',
          title: { es: '', en: '' },
          alt: { es: '', en: '' },
        },
      ],
    });
  }

  return (
    <section
      className="space-y-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/50 dark:bg-[#1f1f1f] sm:p-6"
      aria-labelledby="canonical-book-editor-heading"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            Libro activo / publicado
          </p>
          <h2 id="canonical-book-editor-heading" className="mt-1 flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <BookOpen className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
            Editar ficha completa, imágenes y enlaces del libro
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            Edita todos los datos del libro publicado (títulos, sinopsis, ISBN, páginas, enlaces de compra, portada, contraportada y paneles A+). Pulsa «Guardar catálogo» arriba para publicar los cambios en la web.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {books.length > 1 && (
            <select
              value={selectedBook.slug}
              onChange={(event) => setSelectedSlug(event.target.value)}
              aria-label="Elegir libro publicado"
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 dark:border-[#414141] dark:bg-[#272727] dark:text-white"
            >
              {books.map((book) => (
                <option key={book.slug} value={book.slug}>{book.title.es}</option>
              ))}
            </select>
          )}
          <a
            href={`/es/libros/${selectedBook.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-emerald-700 px-3.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
          >
            <span>Ver ficha pública</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {!overridesColumnAvailable && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-[#272727] dark:text-amber-200">
          Para persistir cambios sobre el libro publicado en base de datos, aplica primero la migración SQL{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs dark:bg-[#181818]">20261221010000_book_overrides_and_social_links.sql</code>{' '}
          en Supabase.
        </p>
      )}

      {uploadingCount > 0 && (
        <p role="status" className="text-xs font-semibold text-amber-700 dark:text-amber-300">
          Subiendo {uploadingCount} imagen(es)… espera antes de guardar el catálogo.
        </p>
      )}

      {/* Textos principales */}
      <div className="grid gap-4 sm:grid-cols-2">
        {(['es', 'en'] as const).map((lang) => (
          <label key={`canon-title-${lang}`} className="space-y-1.5">
            <span className="text-sm font-semibold">{lang === 'es' ? 'Título (ES)' : 'Title (EN)'}</span>
            <input
              className={fieldClass}
              maxLength={160}
              value={effectiveTitle(lang)}
              onChange={(event) => patch({
                title: {
                  es: lang === 'es' ? event.target.value : effectiveTitle('es'),
                  en: lang === 'en' ? event.target.value : effectiveTitle('en'),
                },
              })}
            />
          </label>
        ))}

        {(['es', 'en'] as const).map((lang) => (
          <label key={`canon-sub-${lang}`} className="space-y-1.5">
            <span className="text-sm font-semibold">{lang === 'es' ? 'Subtítulo (ES)' : 'Subtitle (EN)'}</span>
            <input
              className={fieldClass}
              maxLength={220}
              value={effectiveSubtitle(lang)}
              onChange={(event) => patch({
                subtitle: {
                  es: lang === 'es' ? event.target.value : effectiveSubtitle('es'),
                  en: lang === 'en' ? event.target.value : effectiveSubtitle('en'),
                },
              })}
            />
          </label>
        ))}

        {(['es', 'en'] as const).map((lang) => (
          <label key={`canon-desc-${lang}`} className="space-y-1.5">
            <span className="text-sm font-semibold">{lang === 'es' ? 'Sinopsis / Descripción (ES)' : 'Synopsis / Description (EN)'}</span>
            <textarea
              className={`${fieldClass} min-h-28 resize-y`}
              maxLength={2000}
              value={effectiveDescription(lang)}
              onChange={(event) => patch({
                description: {
                  es: lang === 'es' ? event.target.value : effectiveDescription('es'),
                  en: lang === 'en' ? event.target.value : effectiveDescription('en'),
                },
              })}
            />
          </label>
        ))}

        {(['es', 'en'] as const).map((lang) => (
          <label key={`canon-format-${lang}`} className="space-y-1.5">
            <span className="text-sm font-semibold">{lang === 'es' ? 'Formato (ES)' : 'Format (EN)'}</span>
            <input
              className={fieldClass}
              maxLength={120}
              placeholder={lang === 'es' ? 'Tapa blanda, tapa dura y Kindle' : 'Paperback, hardcover and Kindle'}
              value={effectiveFormat(lang)}
              onChange={(event) => patch({
                format: {
                  es: lang === 'es' ? event.target.value : effectiveFormat('es'),
                  en: lang === 'en' ? event.target.value : effectiveFormat('en'),
                },
              })}
            />
          </label>
        ))}

        {(['es', 'en'] as const).map((lang) => (
          <label key={`canon-badge-${lang}`} className="space-y-1.5">
            <span className="text-sm font-semibold">{lang === 'es' ? 'Distintivo / Badge (ES)' : 'Badge (EN)'}</span>
            <input
              className={fieldClass}
              maxLength={80}
              value={effectiveBadge(lang)}
              onChange={(event) => patch({
                badge: {
                  es: lang === 'es' ? event.target.value : effectiveBadge('es'),
                  en: lang === 'en' ? event.target.value : effectiveBadge('en'),
                },
              })}
            />
          </label>
        ))}
      </div>

      {/* Metadatos editoriales */}
      <div className="grid gap-4 border-t border-slate-200 pt-5 dark:border-[#313131] sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Autoría</span>
          <input
            className={fieldClass}
            maxLength={120}
            value={current.author ?? selectedBook.author}
            onChange={(event) => patch({ author: event.target.value })}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Editorial</span>
          <input
            className={fieldClass}
            maxLength={120}
            value={current.publisher ?? selectedBook.publisher}
            onChange={(event) => patch({ publisher: event.target.value })}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Edad recomendada</span>
          <input
            className={fieldClass}
            maxLength={60}
            value={current.ageRange ?? selectedBook.ageRange}
            onChange={(event) => patch({ ageRange: event.target.value })}
            placeholder="3–9 años"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Número de páginas</span>
          <input
            type="number"
            min={1}
            max={5000}
            className={fieldClass}
            value={current.pageCount ?? selectedBook.pageCount ?? ''}
            onChange={(event) => {
              const num = Number(event.target.value);
              patch({ pageCount: Number.isFinite(num) && num > 0 ? Math.round(num) : undefined });
            }}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Fecha de publicación</span>
          <input
            type="date"
            className={fieldClass}
            value={current.publicationDate ?? selectedBook.publicationDate}
            onChange={(event) => patch({ publicationDate: event.target.value })}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Estado editorial</span>
          <select
            className={fieldClass}
            value={current.publicationStatus ?? selectedBook.publicationStatus}
            onChange={(event) => patch({ publicationStatus: event.target.value === 'coming-soon' ? 'coming-soon' : 'published' })}
          >
            <option value="published">Publicado</option>
            <option value="coming-soon">Próximamente</option>
          </select>
        </label>
      </div>

      {/* ISBN & Idiomas */}
      <div className="grid gap-5 border-t border-slate-200 pt-5 dark:border-[#313131] sm:grid-cols-2">
        <div className="space-y-2">
          <span className="block text-sm font-semibold">Códigos ISBN-13</span>
          <div className="flex flex-wrap gap-2">
            {effectiveIsbns.map((code, idx) => (
              <span key={`${code}-${idx}`} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-[#272727] dark:text-slate-200">
                {code}
                <button
                  type="button"
                  onClick={() => patch({ isbn: effectiveIsbns.filter((_, i) => i !== idx) })}
                  aria-label={`Quitar ISBN ${code}`}
                  className="text-slate-500 hover:text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className={fieldClass}
              value={isbnDraft}
              onChange={(event) => setIsbnDraft(event.target.value)}
              placeholder="979-8..."
              maxLength={32}
            />
            <button
              type="button"
              onClick={() => {
                const value = isbnDraft.trim();
                if (!value || effectiveIsbns.includes(value)) return;
                patch({ isbn: [...effectiveIsbns, value] });
                setIsbnDraft('');
              }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-emerald-700 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
            >
              Añadir
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold">Idiomas disponibles</span>
          <div className="flex flex-wrap gap-2">
            {effectiveLanguages.map((lang, idx) => (
              <span key={`${lang}-${idx}`} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-[#272727] dark:text-slate-200">
                {lang}
                <button
                  type="button"
                  onClick={() => patch({ languages: effectiveLanguages.filter((_, i) => i !== idx) })}
                  aria-label={`Quitar idioma ${lang}`}
                  className="text-slate-500 hover:text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className={fieldClass}
              value={langDraft}
              onChange={(event) => setLangDraft(event.target.value)}
              placeholder="Español, English…"
              maxLength={40}
            />
            <button
              type="button"
              onClick={() => {
                const value = langDraft.trim();
                if (!value || effectiveLanguages.includes(value)) return;
                patch({ languages: [...effectiveLanguages, value] });
                setLangDraft('');
              }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-emerald-700 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
            >
              Añadir
            </button>
          </div>
        </div>
      </div>

      {/* Enlaces de compra */}
      <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-[#313131]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold">Enlaces de compra</h3>
          <button
            type="button"
            onClick={() => patch({ purchaseLinks: [...effectivePurchaseLinks, { storeName: 'Amazon', url: 'https://' }] })}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-emerald-700 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
          >
            <Plus className="h-3.5 w-3.5" /> Añadir tienda
          </button>
        </div>
        {effectivePurchaseLinks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No hay enlaces adicionales. (El selector de tiendas locales de Amazon se mantiene activo automáticamente.)</p>
        ) : (
          <div className="space-y-2">
            {effectivePurchaseLinks.map((link, idx) => (
              <div key={`store-${idx}`} className="grid gap-2 sm:grid-cols-[12rem_1fr_auto]">
                <input
                  className={fieldClass}
                  value={link.storeName}
                  placeholder="Tienda (ej. Amazon ES)"
                  onChange={(event) => patch({
                    purchaseLinks: effectivePurchaseLinks.map((item, i) => (i === idx ? { ...item, storeName: event.target.value } : item)),
                  })}
                />
                <input
                  type="url"
                  className={fieldClass}
                  value={link.url}
                  placeholder="https://www.amazon.es/..."
                  onChange={(event) => patch({
                    purchaseLinks: effectivePurchaseLinks.map((item, i) => (i === idx ? { ...item, url: event.target.value } : item)),
                  })}
                />
                <button
                  type="button"
                  onClick={() => patch({ purchaseLinks: effectivePurchaseLinks.filter((_, i) => i !== idx) })}
                  aria-label="Eliminar enlace"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-rose-200 px-3 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portada y contraportada */}
      <div className="grid gap-6 border-t border-slate-200 pt-5 dark:border-[#313131] lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#313131] dark:bg-[#181818]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold">Portada frontal</h3>
            {current.coverImageUrl && (
              <button
                type="button"
                onClick={() => patch({ coverImageUrl: undefined, coverImagePath: undefined })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar original
              </button>
            )}
          </div>
          <ImageUploadField
            label="Subir nueva portada"
            hint="WebP o JPEG (máx. 8 MB). Se actualizará en portada, catálogo, ficha y Open Graph."
            target="book-cover"
            value={effectiveCoverUrl}
            onChange={() => undefined}
            onValueChange={(url, path) => patch({ coverImageUrl: url || undefined, coverImagePath: path || undefined })}
            onUploadingChange={trackUploading}
            preserveOnUnmount
          />
          <input
            className={fieldClass}
            value={effectiveCoverAltEs}
            placeholder="Texto alt portada (ES)"
            onChange={(event) => patch({ coverImageAlt: { es: event.target.value, en: effectiveCoverAltEn } })}
          />
          <input
            className={fieldClass}
            value={effectiveCoverAltEn}
            placeholder="Cover alt text (EN)"
            onChange={(event) => patch({ coverImageAlt: { es: effectiveCoverAltEs, en: event.target.value } })}
          />
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#313131] dark:bg-[#181818]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold">Contraportada</h3>
            {current.backCoverImageUrl && (
              <button
                type="button"
                onClick={() => patch({ backCoverImageUrl: undefined, backCoverImagePath: undefined })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar original
              </button>
            )}
          </div>
          <ImageUploadField
            label="Subir nueva contraportada"
            hint="WebP o JPEG (máx. 8 MB). Visible en la ficha detallada del libro."
            target="book-back-cover"
            value={effectiveBackCoverUrl}
            onChange={() => undefined}
            onValueChange={(url, path) => patch({ backCoverImageUrl: url || undefined, backCoverImagePath: path || undefined })}
            onUploadingChange={trackUploading}
            preserveOnUnmount
          />
          <input
            className={fieldClass}
            value={effectiveBackCoverAltEs}
            placeholder="Texto alt contraportada (ES)"
            onChange={(event) => patch({ backCoverImageAlt: { es: event.target.value, en: effectiveBackCoverAltEn } })}
          />
          <input
            className={fieldClass}
            value={effectiveBackCoverAltEn}
            placeholder="Back cover alt text (EN)"
            onChange={(event) => patch({ backCoverImageAlt: { es: effectiveBackCoverAltEs, en: event.target.value } })}
          />
        </div>
      </div>

      {/* Paneles A+ */}
      <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-[#313131]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ImagePlus className="h-4 w-4 text-amber-500" />
              Galería interior / Contenido A+ ({effectiveAPlus.length})
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Imágenes horizontales que aparecen bajo el hero del libro en su ficha pública.
            </p>
          </div>
          <div className="flex gap-2">
            {current.aPlusPanels && (
              <button
                type="button"
                onClick={() => patch({ aPlusPanels: undefined })}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#414141] dark:text-slate-200 dark:hover:bg-[#272727]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar A+
              </button>
            )}
            <button
              type="button"
              onClick={addAPlusPanel}
              disabled={effectiveAPlus.length >= 10}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-emerald-700 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/60 dark:text-emerald-200 dark:hover:bg-[#272727]"
            >
              <Plus className="h-3.5 w-3.5" /> Añadir panel A+
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {effectiveAPlus.map((panel, index) => (
            <div key={panel.id} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-[#313131]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Panel #{index + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveAPlusPanel(index, -1)}
                    aria-label="Subir panel"
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#272727]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === effectiveAPlus.length - 1}
                    onClick={() => moveAPlusPanel(index, 1)}
                    aria-label="Bajar panel"
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-[#272727]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAPlusPanel(index)}
                    aria-label="Eliminar panel"
                    className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {panel.src && (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-[#414141] dark:bg-[#181818]">
                  <ContentImage src={panel.src} alt={panel.alt.es || panel.title.es} className="aspect-[16/10] w-full object-cover" />
                </div>
              )}
              <ImageUploadField
                label="Imagen del panel A+"
                hint="Recomendado 1600×980 WebP/JPEG."
                target="book-aplus"
                value={panel.src}
                onChange={() => undefined}
                onValueChange={(src, path) => updateAPlusPanel(index, (item) => ({ ...item, src, path }))}
                onUploadingChange={trackUploading}
                preserveOnUnmount
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className={fieldClass}
                  value={panel.title.es}
                  placeholder="Título (ES)"
                  onChange={(event) => updateAPlusPanel(index, (item) => ({ ...item, title: { ...item.title, es: event.target.value } }))}
                />
                <input
                  className={fieldClass}
                  value={panel.title.en}
                  placeholder="Title (EN)"
                  onChange={(event) => updateAPlusPanel(index, (item) => ({ ...item, title: { ...item.title, en: event.target.value } }))}
                />
                <input
                  className={fieldClass}
                  value={panel.alt.es}
                  placeholder="Texto alt (ES)"
                  onChange={(event) => updateAPlusPanel(index, (item) => ({ ...item, alt: { ...item.alt, es: event.target.value } }))}
                />
                <input
                  className={fieldClass}
                  value={panel.alt.en}
                  placeholder="Alt text (EN)"
                  onChange={(event) => updateAPlusPanel(index, (item) => ({ ...item, alt: { ...item.alt, en: event.target.value } }))}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
