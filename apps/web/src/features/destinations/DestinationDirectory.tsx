'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Location } from '@curileta/cms';
import type { Locale } from '@curileta/i18n';
import { ChevronDown, Compass, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { ContentImage } from '@/components/ContentImage';
import { InteriorPageHero } from '@/components/InteriorPageHero';

export function DestinationDirectory({ locale, locations }: { locale: Locale; locations: Location[] }) {
  const isEn = locale === 'en';
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('all');
  const [segment, setSegment] = useState('all');
  const countries = useMemo(() => [...new Set(locations.map((location) => location.country[locale] || location.country.es))].sort((a, b) => a.localeCompare(b, locale)), [locations, locale]);
  const segments = useMemo(() => [...new Set(locations.flatMap((location) => location.segments || []))].sort((a, b) => a.localeCompare(b)), [locations]);
  const results = useMemo(() => locations.filter((location) => {
    const text = [location.name.es, location.name.en, location.country.es, location.country.en, location.theme?.es, location.theme?.en, location.description.es, location.description.en, ...(location.segments || [])].filter(Boolean).join(' ').toLocaleLowerCase(locale);
    if (query && !text.includes(query.toLocaleLowerCase(locale))) return false;
    if (country !== 'all' && (location.country[locale] || location.country.es) !== country) return false;
    if (segment !== 'all' && !location.segments?.includes(segment)) return false;
    return true;
  }), [locations, query, country, segment, locale]);
  const filtersActive = Boolean(query || country !== 'all' || segment !== 'all');

  function clearFilters() {
    setQuery('');
    setCountry('all');
    setSegment('all');
  }

  return (
    <div className="min-h-screen bg-[var(--background-canvas)] px-5 pb-24 pt-page text-[var(--text-primary)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <InteriorPageHero
          icon={<Compass className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? `Curileta’s illustrated atlas · ${locations.length} stops` : `Atlas ilustrado de Curileta · ${locations.length} paradas`}
          eyebrowIcon={<Compass className="h-3.5 w-3.5" />}
          title={isEn ? 'Every place holds' : 'Cada lugar guarda'}
          accentTitle={isEn ? 'a story to discover.' : 'una historia por descubrir.'}
          description={isEn
            ? 'Browse every stop on Curileta’s journey. Search by place, country or theme, then open a destination to see its photos and video scenes.'
            : 'Recorre todas las paradas del viaje de Curileta. Busca por lugar, país o tema y abre cada destino para ver sus fotografías y escenas de vídeo.'}
        />

        <section
          className="rounded-2xl border border-[#d4ddd2] bg-white p-5 shadow-[0_18px_50px_rgba(18,46,35,0.08)] dark:border-[#313131] dark:bg-[#1F1F1F] dark:shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-6"
          aria-labelledby="destination-filters-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5ebe3] pb-4 dark:border-[#313131]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-[#272727] dark:text-[var(--seasonal-accent)]">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="destination-filters-heading" className="text-base font-semibold text-[#162821] dark:text-white">
                {isEn ? 'Find a destination' : 'Encuentra un destino'}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <p
                aria-live="polite"
                className="rounded-full border border-[#dce4da] bg-[#f6f9f4] px-3 py-1 text-xs font-semibold text-[#2e483c] dark:border-[#313131] dark:bg-[#181818] dark:text-slate-200"
              >
                {isEn ? `${results.length} of ${locations.length} destinations` : `${results.length} de ${locations.length} destinos`}
              </p>
              {filtersActive && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#d4ddd2] bg-white px-3 text-xs font-semibold text-[#19382e] transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:border-[#313131] dark:bg-[#272727] dark:text-white dark:hover:bg-[#313131]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Clear' : 'Limpiar'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-end">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="destination-search-input" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3e5549] dark:text-slate-300">
                {isEn ? 'Search' : 'Buscar'}
              </label>
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4c6358] dark:text-slate-400" />
                <input
                  id="destination-search-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isEn ? 'Place, country or story theme' : 'Lugar, país o tema del viaje'}
                  className="block h-12 w-full rounded-xl border border-[#c5d1c3] bg-[#f7faf6] pl-10 pr-10 text-sm font-medium text-[#162821] placeholder:text-[#5d6e64] outline-none transition-all duration-300 focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-700/25 dark:border-[#313131] dark:bg-[#181818] dark:text-white dark:placeholder:text-[#9B9B9B] dark:focus:border-[var(--seasonal-accent)] dark:focus:bg-[#181818] dark:focus:ring-[var(--seasonal-accent)]/30"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={isEn ? 'Clear search' : 'Borrar búsqueda'}
                    className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#4c6358] transition-colors hover:bg-black/5 hover:text-[#162821] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="destination-country-select" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3e5549] dark:text-slate-300">
                {isEn ? 'Country or region' : 'País o región'}
              </label>
              <div className="relative flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-[#c5d1c3] bg-[#f7faf6] px-3.5 text-sm font-medium text-[#162821] transition-all duration-300 focus-within:border-emerald-700 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-700/25 dark:border-[#313131] dark:bg-[#181818] dark:text-white dark:focus-within:border-[var(--seasonal-accent)] dark:focus-within:ring-[var(--seasonal-accent)]/30">
                <span className="truncate leading-none">
                  {country === 'all' ? (isEn ? 'All countries' : 'Todos los países') : country}
                </span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[#4c6358] dark:text-slate-400" />
                <select
                  id="destination-country-select"
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                >
                  <option value="all" className="bg-white text-[#162821] dark:bg-[#181818] dark:text-white">
                    {isEn ? 'All countries' : 'Todos los países'}
                  </option>
                  {countries.map((item) => (
                    <option key={item} value={item} className="bg-white text-[#162821] dark:bg-[#181818] dark:text-white">
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {segments.length > 0 && (
            <div className="mt-5 border-t border-[#e5ebe3] pt-4 dark:border-[#313131]">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#3e5549] dark:text-slate-300">
                {isEn ? 'Story segments' : 'Segmentos del relato'}
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label={isEn ? 'Filter by story segment' : 'Filtrar por segmento'}>
                <button
                  type="button"
                  aria-pressed={segment === 'all'}
                  onClick={() => setSegment('all')}
                  className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    segment === 'all'
                      ? 'border-[#1c493b] bg-[#1c493b] text-white dark:border-[var(--seasonal-accent)] dark:bg-[var(--seasonal-accent)] dark:text-[#131209]'
                      : 'border-[#cfd9cc] bg-[#f7faf6] text-[#20352c] hover:bg-emerald-50 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-200 dark:hover:bg-[#272727]'
                  }`}
                >
                  {isEn ? 'All segments' : 'Todos'}
                </button>
                {segments.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={segment === item}
                    onClick={() => setSegment(item)}
                    className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                      segment === item
                        ? 'border-[#1c493b] bg-[#1c493b] text-white dark:border-[var(--seasonal-accent)] dark:bg-[var(--seasonal-accent)] dark:text-[#131209]'
                        : 'border-[#cfd9cc] bg-[#f7faf6] text-[#20352c] hover:bg-emerald-50 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-200 dark:hover:bg-[#272727]'
                    }`}
                  >
                    {item.replaceAll('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {results.length ? (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((location, index) => (
              <li key={location.slug}>
                <Link
                  href={`/${locale}/destinos/${location.slug}`}
                  className="group block h-full overflow-hidden rounded-2xl bg-[#fffdf8] shadow-[0_16px_55px_rgba(24,54,41,0.08)] ring-1 ring-[#20352c]/[0.08] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:bg-[#1F1F1F] dark:ring-[#313131]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#e7ece5] dark:bg-[#181818]">
                    {location.heroImage.url ? (
                      <ContentImage
                        src={location.heroImage.url}
                        alt={location.heroImage.alt[locale] || location.heroImage.alt.es || location.name[locale] || location.name.es}
                        loading={index < 3 ? 'eager' : 'lazy'}
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-emerald-900 dark:text-emerald-300">
                        <MapPin className="h-8 w-8" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-[#12261f]/80 px-5 py-4 text-white">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                        <MapPin className="h-4 w-4 text-amber-300" />
                        {location.country[locale] || location.country.es}
                      </span>
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#20352c]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6">
                    <h2 style={{ textWrap: 'balance' }} className="font-display text-2xl font-semibold tracking-tight text-[#20352c] dark:text-white">
                      {location.name[locale] || location.name.es}
                    </h2>
                    <p style={{ textWrap: 'pretty' }} className="mt-3 line-clamp-3 text-sm leading-6 text-[#4d5f54] dark:text-slate-300">
                      {location.description[locale] || location.description.es}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(location.segments || []).map((item) => (
                        <span key={item} className="rounded-full bg-[#eef2ea] px-2.5 py-1 text-xs font-medium text-[#486454] dark:bg-[#272727] dark:text-slate-300">
                          {item.replaceAll('-', ' ')}
                        </span>
                      ))}
                    </div>
                    <span className="mt-5 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-[var(--seasonal-accent)]">
                      {isEn ? 'Open destination' : 'Abrir destino'}
                      <span aria-hidden="true" className="transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1">→</span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <section className="mt-8 rounded-2xl border border-dashed border-[#cbd6c8] bg-[#fffdf8] px-6 py-12 text-center dark:border-[#313131] dark:bg-[#1F1F1F]" aria-live="polite">
            <Search className="mx-auto h-7 w-7 text-emerald-800 dark:text-[var(--seasonal-accent)]" />
            <h2 className="mt-3 font-display text-xl font-semibold text-[#19382e] dark:text-white">
              {isEn ? 'No destinations match those filters' : 'No encontramos destinos con esos filtros'}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#5c6b61] dark:text-slate-300">
              {isEn ? 'Try another search or clear the filters to see the whole journey.' : 'Prueba otra búsqueda o limpia los filtros para recorrer todo el viaje.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-10 rounded-xl bg-[#1c493b] px-4 py-2 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#27634e] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:bg-[var(--seasonal-accent)] dark:text-[#131209]"
            >
              {isEn ? 'Show every destination' : 'Mostrar todos los destinos'}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
