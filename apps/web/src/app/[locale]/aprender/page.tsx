import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@curileta/i18n';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { ArrowRight, BookOpen, Compass, GameController, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { ContentImage } from '@/components/ContentImage';
import { InteriorPageHero } from '@/components/InteriorPageHero';
import { LEARNING_TOPICS } from '@/features/learning/learningTopics';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/aprender',
    titleEs: 'Recursos educativos, cuentos de viajes y actividades para niños (3 a 9 años)',
    titleEn: 'Educational guides, travel stories and activities for kids (ages 3 to 9)',
    descriptionEs: 'Guías prácticas para familias y aulas: cuentos infantiles de viajes, geografía por países, juegos educativos sin registro, lectura, trazos, valores e imprimibles gratis.',
    descriptionEn: 'Practical guides for families and classrooms: kids travel stories, world geography, free educational games without registration, reading, tracing, values and printables.',
  });
}

export default async function LearningHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const pageUrl = `${SITE_URL}/${locale}/aprender`;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Learning guides' : 'Aprender', url: pageUrl },
  ]);

  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Educational guides and activities for kids' : 'Guías educativas y actividades para niños',
    description: isEn
      ? 'Free family and classroom guides covering travel stories, geography, reading, free games and printable activities for ages 3 to 9.'
      : 'Guías gratuitas para familias y aulas sobre cuentos de viajes, geografía, lectura, juegos sin registro y actividades imprimibles de 3 a 9 años.',
    url: pageUrl,
    items: LEARNING_TOPICS.map((topic) => ({
      name: isEn ? topic.headlineEn : topic.headlineEs,
      url: `${SITE_URL}/${locale}/aprender/${topic.slug}`,
      description: isEn ? topic.metaDescriptionEn : topic.metaDescriptionEs,
      image: `${SITE_URL}${topic.image}`,
    })),
  });

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: isEn ? 'Are these educational guides and games free?' : '¿Son gratuitas estas guías y actividades educativas?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: isEn
            ? 'Yes. All six learning guides, twelve educational games and downloadable sheets are free and require no account.'
            : 'Sí. Las seis guías educativas, los doce juegos y los recursos imprimibles son gratuitos y no requieren registro.',
        },
      },
      {
        '@type': 'Question',
        name: isEn ? 'What ages are these activities best for?' : '¿Para qué edades están pensadas estas actividades?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: isEn
            ? 'Each guide includes concrete ideas grouped for ages 3 to 5, 5 to 7 and 7 to 9.'
            : 'Cada guía incluye ideas concretas divididas para edades de 3 a 5, 5 a 7 y 7 a 9 años.',
        },
      },
    ],
  };

  return (
    <div className="dark min-h-screen bg-[#131209] px-5 pb-24 pt-page text-white sm:px-8 lg:px-12">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(faqSchema) }} />

      <div className="mx-auto max-w-7xl space-y-12">
        <InteriorPageHero
          icon={<BookOpen className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Guides for families and classrooms' : 'Guías para familias y aulas'}
          eyebrowIcon={<Sparkle className="h-3.5 w-3.5" aria-hidden="true" />}
          title={isEn ? 'Learning through' : 'Aprender con cuentos,'}
          accentTitle={isEn ? 'stories and play.' : 'viajes y juego.'}
          description={isEn
            ? 'Practical ideas for ages 3 to 9 linking travel stories, world geography, early reading, friendship values, free games and screen free printables.'
            : 'Ideas prácticas de 3 a 9 años que unen cuentos de viajes, geografía por países, lectura temprana, valores de amistad, juegos sin registro y láminas imprimibles.'}
        />

        <section aria-label={isEn ? 'Educational topics' : 'Temas educativos'} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {LEARNING_TOPICS.map((topic) => (
            <article
              key={topic.slug}
              className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#313131] bg-[#1F1F1F] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-emerald-400/60"
            >
              <Link href={`/${locale}/aprender/${topic.slug}`} className="group block overflow-hidden">
                <div className="aspect-[16/9] overflow-hidden bg-[#181818]">
                  <ContentImage
                    src={topic.image}
                    alt={isEn ? topic.imageAltEn : topic.imageAltEs}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                </div>
              </Link>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {isEn ? topic.eyebrowEn : topic.eyebrowEs}
                </p>
                <h2 className="mt-2 text-balance text-xl font-bold leading-snug text-white">
                  <Link href={`/${locale}/aprender/${topic.slug}`} className="hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                    {isEn ? topic.headlineEn : topic.headlineEs}
                  </Link>
                </h2>
                <p className="mt-3 text-pretty text-sm leading-6 text-slate-300">
                  {isEn ? topic.leadEn : topic.leadEs}
                </p>
                <Link
                  href={`/${locale}/aprender/${topic.slug}`}
                  className="mt-auto inline-flex min-h-11 items-center gap-2 pt-5 text-sm font-semibold text-emerald-300 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-emerald-200"
                >
                  <span>{isEn ? 'Read the guide' : 'Abrir guía'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section className="grid gap-4 rounded-3xl border border-[#313131] bg-[#181818] p-6 sm:grid-cols-3 sm:p-8">
          <Link href={`/${locale}/juegos`} className="flex items-center gap-3 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-4 font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60">
            <GameController className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>{isEn ? '12 free kids games' : '12 juegos gratis sin registro'}</span>
          </Link>
          <Link href={`/${locale}/destinos`} className="flex items-center gap-3 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-4 font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60">
            <Compass className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
            <span>{isEn ? 'Explore world destinations' : 'Explorar destinos del atlas'}</span>
          </Link>
          <Link href={`/${locale}/libros/las-aventuras-de-curileta`} className="flex items-center gap-3 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-4 font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60">
            <BookOpen className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>{isEn ? 'Discover the book' : 'Descubrir el libro ilustrado'}</span>
          </Link>
        </section>
      </div>
    </div>
  );
}
