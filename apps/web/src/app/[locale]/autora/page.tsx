import { ContentImage } from '@/components/ContentImage';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Feather } from 'lucide-react';
import { isValidLocale } from '@curileta/i18n';
import { getAuthorPages } from '@/lib/author-pages.server';
import { buildPageMetadata } from '@/lib/seo-metadata';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/autora',
    titleEs: 'Autoras de Curileta',
    titleEn: 'Curileta Authors',
    descriptionEs: 'Conoce a las autoras e ilustradoras que dan vida a los libros de Curileta.',
    descriptionEn: 'Meet the authors and illustrators who bring Curileta books to life.',
  });
}

export default async function AuthorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const authors = await getAuthorPages();
  const isEn = locale === 'en';

  return (
    <section className="min-h-[70vh] bg-[#f8f6ef] pt-page pb-16 text-slate-900 dark:bg-[#181818] dark:text-white sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          href={`/${locale}`}
          className="mb-8 inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-emerald-900 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-200 dark:hover:bg-[#272727]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isEn ? 'Back to home' : 'Volver al inicio'}
        </Link>

        <header className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
            <Feather className="h-4 w-4" aria-hidden="true" />
            {isEn ? 'Stories and storytellers' : 'Historias y autoras'}
          </p>
          <h1 className="mt-3 text-balance font-display text-4xl font-bold tracking-tight sm:text-5xl">
            {isEn ? 'Meet the authors' : 'Conoce a las autoras'}
          </h1>
          <p className="mt-4 text-pretty text-base leading-7 text-slate-600 dark:text-slate-300">
            {isEn ? 'Discover the people who bring Curileta books to life.' : 'Descubre quién da vida a los libros de Curileta.'}
          </p>
        </header>

        {authors.length ? (
          <div className={`mt-10 grid gap-6 ${authors.length === 1 ? 'max-w-3xl' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {authors.map((author) => {
              const authorName = author.name[locale] || author.name.es;
              return (
                <article
                  key={author.slug}
                  className={`flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f] ${authors.length === 1 ? 'sm:flex-row sm:items-center sm:p-8' : ''}`}
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-amber-300/40 bg-[#f0eee6] shadow-md dark:bg-[#272727] sm:h-28 sm:w-28">
                    {author.portrait_url ? (
                      <ContentImage
                        src={author.portrait_url}
                        alt={isEn ? `Portrait of ${authorName}` : `Retrato de ${authorName}`}
                        width={135}
                        height={135}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-emerald-900 dark:text-emerald-200" aria-hidden="true">
                        {authorName.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl font-semibold">{authorName}</h2>
                    <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {author.biography[locale] || author.biography.es}
                    </p>
                    <Link
                      href={`/${locale}/autora/${author.slug}`}
                      className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full bg-emerald-800 px-5 py-2 text-sm font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <span>{isEn ? 'Meet the author' : 'Conocer a la autora'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-[#313131] dark:bg-[#1f1f1f]">
            <h2 className="text-xl font-semibold">{isEn ? 'Author pages are in preparation' : 'Las páginas de autoras están en preparación'}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-300">
              {isEn ? 'New author profiles will appear here when they are published.' : 'Los nuevos perfiles aparecerán aquí cuando se publiquen.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
