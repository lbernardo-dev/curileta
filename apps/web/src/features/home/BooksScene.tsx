'use client';

import React from 'react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Locale } from '@curileta/i18n';
import type { Book } from '@curileta/cms';
import { ArrowRight, ArrowSquareOut, BookOpenText, CheckCircle, MapPin } from '@phosphor-icons/react';
import { analytics } from '@curileta/analytics';
import { AmazonMarketplaceLink } from '@/components/AmazonMarketplaceLink';
import { CURILETA_BOOK_SLUG } from '@/lib/amazon-marketplace';
import { getBookCoverImage } from '@/lib/book-art';
import { getImageFrame, type ImageFrameMap } from '@/lib/image-frames';
import { BookCoverPanel } from '@/components/BookCoverPanel';
import { SectionEmblem } from '@/components/SectionEmblem';
import { isBookPublished } from '@/lib/book-catalog';

interface BooksSceneProps {
  locale: Locale;
  books: Book[];
  amazonCountry: string | null;
  imageFrames: ImageFrameMap;
  currentTimestamp: number;
  children?: ReactNode;
}

export const BooksScene: React.FC<BooksSceneProps> = ({ locale, books = [], amazonCountry, imageFrames, currentTimestamp, children }) => {
  const isEn = locale === 'en';
  const destinationNamesEn: Record<string, string> = {
    México: 'Mexico', Perú: 'Peru', Egipto: 'Egypt', Islandia: 'Iceland', Japón: 'Japan',
    Australia: 'Australia', 'Nueva Zelanda': 'New Zealand', China: 'China', Italia: 'Italy',
    Francia: 'France', España: 'Spain',
  };

  return (
    <section id="libros" className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-24 text-[var(--landing-ink)] sm:px-8 sm:py-28 lg:px-12">
      <div className="relative mx-auto max-w-7xl">
        <header className="mx-auto mb-14 max-w-3xl text-center sm:mb-16">
          <SectionEmblem icon={BookOpenText} tone="amber" label={isEn ? 'Curileta books' : 'Libros de Curileta'} />
          <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
            {isEn ? 'Every page opens a new place.' : 'Cada página abre un lugar nuevo.'}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[var(--landing-ink-muted)] sm:text-lg">
            {isEn
              ? 'Follow Curileta across the world and read the letters she sends home to Pompón.'
              : 'Acompaña a Curileta por el mundo y descubre las cartas que envía a casa para Pompón.'}
          </p>
        </header>

        <div className={`grid gap-6 ${books.length === 1 ? 'grid-cols-1' : 'lg:grid-cols-2 xl:grid-cols-3'}`}>
          {books.map((book) => {
            const isCuriletaBook = book.slug === CURILETA_BOOK_SLUG || book.id === CURILETA_BOOK_SLUG;
            const isPublished = isBookPublished(book, currentTimestamp);
            const title = book.title[locale] || book.title.es;
            const subtitle = book.subtitle?.[locale] || book.subtitle?.es;
            const description = book.description[locale] || book.description.es;
            const badge = book.badge?.[locale] || book.badge?.es;
            const format = book.format?.[locale] || book.format?.es;
            const coverImage = getBookCoverImage(book);
            const coverFrame = isCuriletaBook ? getImageFrame(imageFrames, 'home-books-cover') : null;

            return (
              <article
                key={book.id || book.slug}
                className={`group ${books.length === 1 ? 'mx-auto w-full max-w-5xl lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]' : 'flex flex-col'} h-full min-w-0 overflow-hidden rounded-3xl border border-emerald-950/40 bg-white text-slate-900 shadow-[0_24px_70px_rgba(2,18,13,0.3)] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-2xl dark:border-[#383838] dark:bg-[#1F1F1F] dark:text-white`}
              >
                <div className={`relative overflow-hidden ${books.length === 1 ? 'aspect-[5/4] lg:aspect-auto lg:min-h-[30rem]' : 'aspect-[5/4] sm:aspect-[16/10]'}`}>
                  <div className="h-full w-full [perspective:1400px]">
                    <div className="relative h-full w-full [transform-style:preserve-3d] [transform:rotateY(-7deg)] transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:[transform:rotateY(0deg)] motion-reduce:[transform:none]">
                      <BookCoverPanel
                        src={coverImage.url}
                        alt={coverImage.alt[locale] || coverImage.alt.es}
                        locale={locale}
                        upcoming={!isPublished}
                        frame={coverFrame}
                        fillContainer
                      />
                      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-[linear-gradient(90deg,rgba(0,0,0,0.42),rgba(0,0,0,0))]" />
                      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-[linear-gradient(270deg,rgba(0,0,0,0.22),rgba(0,0,0,0))]" />
                    </div>
                  </div>
                  {!isCuriletaBook && isPublished && (
                    <span className="absolute bottom-4 left-4 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#20352c] shadow-sm">
                      {isEn ? 'Story illustration' : 'Ilustración del relato'}
                    </span>
                  )}
                </div>

                  <div className="flex min-w-0 flex-1 flex-col p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${isPublished ? 'bg-emerald-100 text-emerald-900 dark:bg-[#313131] dark:text-emerald-200' : 'bg-amber-100 text-amber-950 dark:bg-[#313131] dark:text-amber-200'}`}>
                        {isPublished ? <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" /> : <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />}
                        {badge || (isPublished ? (isEn ? 'Published' : 'Publicado') : (isEn ? 'Coming soon' : 'Próximamente'))}
                      </span>
                      {book.ageRange && <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-[#272727] dark:text-slate-300">{isEn ? `${book.ageRange.replace(/\baños\b/i, 'years')}${book.languages?.length === 1 && book.languages.includes('Español') ? ' · Spanish edition' : ''}` : book.ageRange}</span>}
                    </div>

                    <h3 className="mt-5 font-display text-2xl font-semibold leading-tight tracking-[-0.03em] text-slate-950 dark:text-white sm:text-3xl">{title}</h3>
                    {subtitle && <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800 dark:text-emerald-300">{subtitle}</p>}
                    <p className="mt-4 line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {format && <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-[#313131] dark:bg-[#272727] dark:text-slate-300">{format}</span>}
                      {book.pageCount && <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-[#313131] dark:bg-[#272727] dark:text-slate-300">{book.pageCount} {isEn ? 'pages' : 'páginas'}</span>}
                      {book.author && <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-[#313131] dark:bg-[#272727] dark:text-slate-300">{isEn ? `By ${book.author}` : `De ${book.author}`}</span>}
                    </div>

                    {book.destinations && book.destinations.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {book.destinations.slice(0, 4).map((destination) => (
                          <span key={destination} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 dark:bg-[#313131] dark:text-emerald-200">
                            <MapPin className="h-3 w-3" aria-hidden="true" />{isEn ? destinationNamesEn[destination] || destination : destination}
                          </span>
                        ))}
                        {book.destinations.length > 4 && <span className="px-1 py-1 text-xs text-slate-500">+{book.destinations.length - 4}</span>}
                      </div>
                    )}

                    <div className="mt-auto flex flex-col items-stretch gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                      <Link
                        href={`/${locale}/libros/${book.slug || book.id}`}
                        onClick={() => analytics.track({ name: 'book_cta_click', properties: { bookId: book.id || book.slug, action: 'details' } })}
                        className="inline-flex min-h-11 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#1c493b] px-5 py-2.5 text-base font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#27634e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        <BookOpenText className="h-4 w-4" aria-hidden="true" />
                        {isEn ? 'Book details' : 'Detalles del libro'}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      {isCuriletaBook && isPublished && (
                        <div className="space-y-2.5">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {isEn ? 'For parents, families & educators (Amazon):' : 'Edición oficial en Amazon para familias y docentes:'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <AmazonMarketplaceLink locale={locale} initialCountry={amazonCountry} compact />
                            <a
                              href="https://www.amazon.com/dp/B0H1ZR6RV7"
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-all duration-300 hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                            >
                              <span>{isEn ? 'Hardcover (B0H1ZR6RV7)' : 'Tapa dura (B0H1ZR6RV7)'}</span>
                              <ArrowSquareOut className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Link href={`/${locale}/libros`} className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-slate-950/40 px-6 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-300 hover:text-slate-950">
            {isEn ? 'Explore the book catalogue' : 'Explorar el catálogo de libros'}
            <ArrowSquareOut className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {children}
      </div>
    </section>
  );
};
