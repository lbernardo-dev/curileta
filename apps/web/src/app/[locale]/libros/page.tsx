import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Locale, isValidLocale } from '@curileta/i18n';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { cmsProvider } from '@/lib/cms';
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3 } from 'lucide-react';
import { AmazonMarketplaceLink } from '@/components/AmazonMarketplaceLink';
import { CURILETA_BOOK_SLUG } from '@/lib/amazon-marketplace';
import { getBookCoverImage } from '@/lib/book-art';
import { getImageFrameSettings } from '@/lib/image-frame-settings.server';
import { getImageFrame } from '@/lib/image-frames';
import { BookCoverPanel } from '@/components/BookCoverPanel';
import { getBookCatalogSettings } from '@/lib/book-catalog.server';
import { isBookPublished, mergeBookCatalog } from '@/lib/book-catalog';
import { getAuthorPages } from '@/lib/author-pages.server';
import { getBookAuthorPage } from '@/lib/author-pages';
import { getRequestTimestamp } from '@/lib/request-time.server';
import { AuthorLandingFeature } from '@/features/home/AuthorLandingFeature';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';
import { InteriorPageHero } from '@/components/InteriorPageHero';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/libros',
    titleEs: 'Cuento ilustrado de viajes para niños (3 a 9 años) | Curileta',
    titleEn: 'Illustrated travel story book for kids (ages 3 to 9) | Curileta',
    descriptionEs: 'Descubre Las Aventuras de Curileta: un cuento ilustrado de 80 páginas sobre viajes, geografía y amistad para niños de 3 a 9 años en tapa blanda, tapa dura y Kindle.',
    descriptionEn: 'Discover The Adventures of Curileta: an 80 page illustrated story book about travel, geography and friendship for ages 3 to 9 in paperback, hardcover and Kindle.',
  });
}

export default async function BooksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [baseBooks, imageFrames, catalogSettings, authorPages] = await Promise.all([
    cmsProvider.getBooks(locale),
    getImageFrameSettings(),
    getBookCatalogSettings(),
    getAuthorPages(),
  ]);
  const books = mergeBookCatalog(baseBooks, catalogSettings);
  const amazonCountry = null;
  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const now = getRequestTimestamp();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Books' : 'Libros', url: `${SITE_URL}/${locale}/libros` },
  ]);
  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Curileta Books' : 'Libros de Curileta',
    description: isEn
      ? 'Illustrated stories by Curileta made for curious readers and families.'
      : 'Historias ilustradas de Curileta para lectores curiosos y familias.',
    url: `${SITE_URL}/${locale}/libros`,
    items: books.map((book) => {
      const cover = getBookCoverImage(book);
      return {
        name: book.title[locale] || book.title.es,
        url: `${SITE_URL}/${locale}/libros/${book.slug}`,
        description: book.description[locale] || book.description.es,
        image: cover.url.startsWith('http') ? cover.url : `${SITE_URL}${cover.url}`,
      };
    }),
  });

  return (
    <div className="min-h-screen bg-[#faf9f4] pt-page pb-16 text-[#20352c] dark:bg-[#131209] dark:text-white sm:pb-24">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-24 lg:px-12">
        <InteriorPageHero
          icon={<BookOpen className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Stories to share' : 'Historias para compartir'}
          eyebrowIcon={<BookOpen className="h-3.5 w-3.5" />}
          title={isEn ? 'A little book.' : 'Un libro pequeño.'}
          accentTitle={isEn ? 'A very big world.' : 'Un mundo enorme.'}
          description={isEn
            ? 'Follow Curileta’s journeys through illustrated stories made for curious readers and shared reading time.'
            : 'Acompaña a Curileta por historias ilustradas para lectores curiosos y momentos de lectura en familia.'}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          {books.map((book) => {
            const isPublished = isBookPublished(book, now);
            const title = book.title[locale] || book.title.es;
            const subtitle = book.subtitle?.[locale] || book.subtitle?.es;
            const description = book.description[locale] || book.description.es;
            const format = book.format?.[locale] || book.format?.es;
            const coverImage = getBookCoverImage(book);
            const isCuriletaBook = book.slug === CURILETA_BOOK_SLUG || book.id === CURILETA_BOOK_SLUG;
            const coverFrame = isCuriletaBook ? getImageFrame(imageFrames, 'catalog-book-cover') : null;
            const authorPage = getBookAuthorPage(book, authorPages);
            const formattedDate = book.publicationDate
              ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(`${book.publicationDate}T12:00:00Z`))
              : (isEn ? 'To be announced' : 'Fecha por anunciar');

            return (
              <article key={book.id} className="flex h-full min-w-0 flex-col overflow-hidden rounded-3xl bg-white text-[#20352c] shadow-[0_18px_60px_rgba(24,54,41,0.08)] ring-1 ring-[#20352c]/[0.08] dark:bg-[#1F1F1F] dark:text-white dark:ring-[#313131]">
                <div className="relative">
                  <BookCoverPanel
                    src={coverImage.url}
                    alt={coverImage.alt[locale] || coverImage.alt.es}
                    locale={locale as Locale}
                    upcoming={!isPublished}
                    frame={coverFrame}
                  />
                  <div className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#254537] shadow-sm">
                    {isPublished ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" /> : <Clock3 className="h-3.5 w-3.5 text-amber-700" />}
                    {isPublished ? (isEn ? 'Published' : 'Publicado') : (isEn ? 'Coming soon' : 'Próximamente')}
                  </div>
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-6 sm:p-8">
                  <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-[#647268] dark:text-slate-300">
                    {(isPublished || book.publicationDate) && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{isPublished ? (isEn ? 'Published' : 'Publicado') : (isEn ? 'Expected' : 'Previsto')}: {formattedDate}</span>}
                    {book.ageRange && <span className="rounded-full bg-[#f1f3eb] px-2.5 py-1 text-[#254537] dark:bg-[#272727] dark:text-slate-200">{book.ageRange}</span>}
                    {book.pageCount && <span>{book.pageCount} {isEn ? 'pages' : 'páginas'}</span>}
                    {format && <span>{format}</span>}
                    {book.author && <span>{isEn ? 'By ' : 'De '}{authorPage
                      ? <Link href={`/${locale}/autora/${authorPage.slug}`} className="font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-300">{authorPage.name[locale] || authorPage.name.es}</Link>
                      : book.author}</span>}
                  </div>
                  <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#20352c] dark:text-white sm:text-3xl">{title}</h2>
                  {subtitle && <p className="mt-2 text-sm font-medium text-emerald-800 dark:text-amber-300">{subtitle}</p>}
                  <p className="mt-4 text-sm leading-6 text-[#5c6b61] dark:text-slate-300">{description}</p>
                  <div className="mt-auto flex w-full flex-col items-start gap-3 border-t border-[#e7eae2] pt-5 dark:border-[#313131]">
                    <Link href={`/${locale}/libros/${book.slug}`} className="inline-flex min-h-11 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#1c493b] px-5 py-2.5 text-base font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#27634e]">
                      {isEn ? 'Book details' : 'Detalles del libro'} <ArrowRight className="h-4 w-4" />
                    </Link>
                    {book.slug === CURILETA_BOOK_SLUG && isPublished && (
                      <AmazonMarketplaceLink locale={locale} initialCountry={amazonCountry} compact />
                    )}
                    {isPublished && (!book.purchaseLinks || book.purchaseLinks.length === 0) && (
                      <span className="text-xs text-[#647268] dark:text-slate-300">{isEn ? 'Retail links will appear when confirmed.' : 'Los puntos de venta se mostrarán cuando estén confirmados.'}</span>
                    )}
                    {!isPublished && <span className="text-xs text-[#647268] dark:text-slate-300">{isEn ? 'Publication details may change.' : 'La fecha prevista puede cambiar.'}</span>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <AuthorLandingFeature
        locale={locale as Locale}
        authors={authorPages}
        books={books}
        headingId="books-authors-heading"
        showEmptyState
      />
    </div>
  );
}
