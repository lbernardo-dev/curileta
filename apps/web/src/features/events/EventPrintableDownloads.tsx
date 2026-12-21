'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import type { EventPrintable } from '@/lib/event-printables.server';
import { Check, Download, Eye, FileText, Palette, Share2, Sparkles, X } from 'lucide-react';

export function EventPrintableDownloads({ resources, locale }: { resources: EventPrintable[]; locale: Locale }) {
  const coloringPages = resources.filter((resource) => resource.resourceType === 'coloring');
  const otherPrintables = resources.filter((resource) => resource.resourceType === 'printable');
  const isEn = locale === 'en';
  const [previewResource, setPreviewResource] = useState<EventPrintable | null>(null);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    if (!previewResource) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewResource(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewResource]);

  async function handleShare(resource: EventPrintable) {
    const title = resource.title[locale] || resource.title.es;
    const text = resource.description[locale] || resource.description.es || title;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/${locale}/descargables`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title, text, url: shareUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(resource.id);
        window.setTimeout(() => setCopiedId((current) => (current === resource.id ? '' : current)), 2200);
      }
    } catch {
      // Ignore user cancellation on native share sheet.
    }
  }

  return (
    <section
      aria-labelledby="event-printables-title"
      className="mt-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--seasonal-surface-light)] text-[var(--seasonal-accent-strong)] ring-1 ring-[var(--border-subtle)] dark:bg-[var(--seasonal-surface-dark)] dark:text-[var(--seasonal-accent)]"
            aria-hidden="true"
          >
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
              {isEn ? 'Print and play' : 'Imprime y juega'}
            </p>
            <h3 id="event-printables-title" className="mt-1 font-display text-xl font-semibold sm:text-2xl">
              {isEn ? 'Downloads for this season' : 'Descargas de esta temporada'}
            </h3>
          </div>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--background-canvas)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
          {resources.length} {isEn ? 'free PDFs' : 'PDFs gratis'}
        </span>
      </div>

      {coloringPages.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--background-canvas)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold">{isEn ? 'Coloring pages' : 'Láminas para colorear'}</h4>
            <span className="rounded-full bg-[var(--seasonal-surface-light)] px-3 py-1 text-xs font-semibold text-[var(--seasonal-accent-strong)] dark:bg-[var(--seasonal-surface-dark)]">
              {isEn ? 'Coming soon' : 'Próximamente'}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            {isEn ? 'We are preparing printable pages to color together.' : 'Estamos preparando láminas imprimibles para colorear en familia.'}
          </p>
        </div>
      ) : (
        <PrintableGroup
          title={isEn ? 'Coloring pages' : 'Láminas para colorear'}
          resources={coloringPages}
          locale={locale}
          copiedId={copiedId}
          onPreview={setPreviewResource}
          onShare={handleShare}
        />
      )}

      {otherPrintables.length > 0 && (
        <PrintableGroup
          title={isEn ? 'More printables' : 'Otros materiales imprimibles'}
          resources={otherPrintables}
          locale={locale}
          copiedId={copiedId}
          onPreview={setPreviewResource}
          onShare={handleShare}
        />
      )}

      {previewResource && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="printable-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPreviewResource(null)}
        >
          <div
            className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--background-primary)] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                  {isEn ? 'Interactive PDF preview' : 'Vista previa del PDF'}
                </p>
                <h4 id="printable-preview-title" className="truncate text-base font-semibold text-[var(--text-primary)]">
                  {previewResource.title[locale] || previewResource.title.es}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/event-printables/${encodeURIComponent(previewResource.slug)}/download?locale=${locale}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[color-mix(in_srgb,var(--seasonal-accent-strong)_80%,black)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Download' : 'Descargar'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewResource(null)}
                  aria-label={isEn ? 'Close preview' : 'Cerrar vista previa'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--background-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="relative flex-1 bg-[#181818]">
              <iframe
                title={previewResource.title[locale] || previewResource.title.es}
                src={`/api/event-printables/${encodeURIComponent(previewResource.slug)}/download?locale=${locale}&preview=1#toolbar=0&view=FitH`}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function PrintableGroup({
  title,
  resources,
  locale,
  copiedId,
  onPreview,
  onShare,
}: {
  title: string;
  resources: EventPrintable[];
  locale: Locale;
  copiedId: string;
  onPreview: (resource: EventPrintable) => void;
  onShare: (resource: EventPrintable) => void;
}) {
  const isEn = locale === 'en';
  return (
    <div className="mt-6">
      <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">{title}</h4>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, idx) => {
          const itemTitle = resource.title[locale] || resource.title.es;
          const itemDescription = resource.description[locale] || resource.description.es;
          const isColoring = resource.resourceType === 'coloring';
          const isCopied = copiedId === resource.id;

          return (
            <li
              key={resource.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-canvas)] shadow-sm transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-[var(--seasonal-accent)]/50 hover:shadow-lg"
            >
              <button
                type="button"
                onClick={() => onPreview(resource)}
                className="relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--seasonal-surface-light)] p-4 text-center transition-colors hover:bg-[var(--seasonal-accent)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)] dark:bg-[var(--seasonal-surface-dark)]"
                aria-label={isEn ? `Preview ${itemTitle}` : `Vista previa de ${itemTitle}`}
              >
                <div className="flex h-24 w-20 flex-col items-center justify-center rounded-lg border border-black/10 bg-white p-2 shadow-md transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:rotate-1 group-hover:scale-105 dark:border-white/15 dark:bg-[#1F1F1F]">
                  {isColoring ? (
                    <Palette className="h-7 w-7 text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-7 w-7 text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]" aria-hidden="true" />
                  )}
                  <span className="mt-1.5 rounded bg-[var(--seasonal-accent)]/15 px-1.5 py-0.5 text-xs font-bold uppercase text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                    PDF A4
                  </span>
                </div>
                <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Tap to preview' : 'Toca para ver'}</span>
                </span>
              </button>

              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h5 className="font-semibold leading-snug text-[var(--text-primary)]">{itemTitle}</h5>
                {itemDescription && (
                  <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-secondary)]">{itemDescription}</p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={`/api/event-printables/${encodeURIComponent(resource.slug)}/download?locale=${locale}`}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[color-mix(in_srgb,var(--seasonal-accent-strong)_80%,black)] px-3.5 py-2 text-xs font-semibold text-white transition-all duration-300 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Download PDF' : 'Descargar PDF'}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onPreview(resource)}
                    aria-label={isEn ? `Preview ${itemTitle}` : `Vista previa de ${itemTitle}`}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--seasonal-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Preview' : 'Ver'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onShare(resource)}
                    aria-label={isEn ? `Share ${itemTitle}` : `Compartir ${itemTitle}`}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--seasonal-accent)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
