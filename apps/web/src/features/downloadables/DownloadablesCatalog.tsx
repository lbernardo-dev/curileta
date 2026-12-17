'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { DownloadSimple, Funnel, Sparkle } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';
import type { DownloadableResourceRecord } from '@/lib/downloadables.server';

const KIND_LABELS: Record<string, { es: string; en: string }> = {
  all: { es: 'Todos', en: 'All' },
  coloring_sheet: { es: 'Láminas', en: 'Coloring' },
  santa_letter: { es: 'Carta Papá Noel', en: 'Santa Letter' },
  reyes_letter: { es: 'Carta Reyes', en: 'Three Kings Letter' },
  envelope: { es: 'Sobres', en: 'Envelopes' },
  mask: { es: 'Máscaras', en: 'Masks' },
  wallpaper_mobile: { es: 'Fondo Móvil (1080×1920)', en: 'Mobile (1080×1920)' },
  wallpaper_desktop: { es: 'Fondo PC (1920×1080)', en: 'Desktop (1920×1080)' },
  wallpaper_tablet: { es: 'Fondo Tablet', en: 'Tablet Wallpaper' },
  printable: { es: 'Imprimibles', en: 'Printables' },
};

const SEASON_LABELS: Record<string, { es: string; en: string }> = {
  all: { es: 'Todas las temporadas', en: 'All seasons' },
  christmas: { es: 'Navidad', en: 'Christmas' },
  reyes: { es: 'Reyes', en: 'Three Kings' },
  new_year: { es: 'Año Nuevo', en: 'New Year' },
  halloween: { es: 'Halloween', en: 'Halloween' },
  spring: { es: 'Primavera', en: 'Spring' },
  summer: { es: 'Verano', en: 'Summer' },
};

export function DownloadablesCatalog({
  locale,
  initialItems,
}: {
  locale: Locale;
  initialItems: DownloadableResourceRecord[];
}) {
  const isEn = locale === 'en';
  const [kindFilter, setKindFilter] = useState('all');
  const [seasonFilter, setSeasonFilter] = useState('all');
  const [ageFilter, setAgeFilter] = useState('all');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    return initialItems.filter((item) => {
      if (kindFilter !== 'all' && item.resource_kind !== kindFilter) return false;
      if (seasonFilter !== 'all' && item.season_key !== seasonFilter) return false;
      if (ageFilter !== 'all' && item.age_range !== 'all' && item.age_range !== ageFilter) return false;
      if (item.locale_scope !== 'both' && item.locale_scope !== locale) return false;
      return true;
    });
  }, [initialItems, kindFilter, seasonFilter, ageFilter, locale]);

  async function trackDownload(slug: string) {
    try {
      const res = await fetch('/api/downloadables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const data = (await res.json()) as { downloadCount?: number };
      if (typeof data.downloadCount === 'number') {
        setCounts((prev) => ({ ...prev, [slug]: data.downloadCount! }));
      }
    } catch {
      // Non-blocking anonymous counter
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1f1f1f]">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          <Funnel size={15} weight="duotone" />
          <span>{isEn ? 'Filters' : 'Filtros'}</span>
        </span>

        <select
          aria-label={isEn ? 'Filter by type' : 'Filtrar por tipo'}
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-slate-300 !bg-white px-3 text-sm font-semibold !text-slate-900 dark:border-white/20 dark:!bg-[#272727] dark:!text-white"
        >
          {Object.entries(KIND_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{isEn ? label.en : label.es}</option>
          ))}
        </select>

        <select
          aria-label={isEn ? 'Filter by season' : 'Filtrar por temporada'}
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-slate-300 !bg-white px-3 text-sm font-semibold !text-slate-900 dark:border-white/20 dark:!bg-[#272727] dark:!text-white"
        >
          {Object.entries(SEASON_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{isEn ? label.en : label.es}</option>
          ))}
        </select>

        <select
          aria-label={isEn ? 'Filter by age' : 'Filtrar por edad'}
          value={ageFilter}
          onChange={(e) => setAgeFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-slate-300 !bg-white px-3 text-sm font-semibold !text-slate-900 dark:border-white/20 dark:!bg-[#272727] dark:!text-white"
        >
          <option value="all">{isEn ? 'All ages' : 'Todas las edades'}</option>
          <option value="3-5">3–5 {isEn ? 'years' : 'años'}</option>
          <option value="6-8">6–8 {isEn ? 'years' : 'años'}</option>
          <option value="9-12">9–12 {isEn ? 'years' : 'años'}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center dark:border-white/15 dark:bg-[#1f1f1f]">
          <Sparkle size={28} weight="duotone" className="mx-auto text-amber-400" />
          <p className="mt-3 text-base font-semibold">
            {isEn ? 'No downloadables match those filters yet.' : 'No hay descargables con esos filtros todavía.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const title = isEn ? item.title.en : item.title.es;
            const description = isEn ? item.description.en : item.description.es;
            const kindLabel = KIND_LABELS[item.resource_kind]
              ? (isEn ? KIND_LABELS[item.resource_kind].en : KIND_LABELS[item.resource_kind].es)
              : item.resource_kind;
            const totalDownloads = counts[item.slug] ?? item.download_count;

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-[#1f1f1f]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  {item.thumbnail_webp_url ? (
                    <Image
                      src={item.thumbnail_webp_url}
                      alt={title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <>
                      <Image
                        src="/images/hero/curileta-world-expedition-clean-v1.jpg"
                        alt={title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                      <div className="relative z-10 flex h-full flex-col items-center justify-center p-4 text-center text-white">
                        <Sparkle size={26} weight="duotone" className="mb-2 text-amber-300" />
                        <span className="font-display text-sm font-semibold">{kindLabel}</span>
                      </div>
                    </>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    {kindLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
                    {description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{description}</p>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.dimensions || 'A4'} · {totalDownloads} {isEn ? 'downloads' : 'descargas'}
                    </span>
                    {item.file_url ? (
                      <a
                        href={item.file_url}
                        download
                        onClick={() => void trackDownload(item.slug)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-300 hover:bg-emerald-500 active:scale-[0.98]"
                      >
                        <DownloadSimple size={16} weight="bold" />
                        <span>{isEn ? 'Download' : 'Descargar'}</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
