import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidLocale, locales } from '@curileta/i18n';
import { generateBreadcrumbSchema } from '@curileta/seo';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle, Compass, GameController } from '@phosphor-icons/react/dist/ssr';
import { ContentImage } from '@/components/ContentImage';
import { GAME_CATALOG_BY_KEY } from '@/features/games/gameCatalog';
import { getLearningTopicBySlug, LEARNING_TOPICS } from '@/features/learning/learningTopics';
import { getPublicDestinations } from '@/lib/destinations.server';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    LEARNING_TOPICS.map((topic) => ({ locale, tema: topic.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tema: string }>;
}): Promise<Metadata> {
  const { locale, tema } = await params;
  const topic = getLearningTopicBySlug(tema);
  if (!topic) return {};
  return buildPageMetadata({
    locale,
    path: `/aprender/${topic.slug}`,
    titleEs: topic.metaTitleEs,
    titleEn: topic.metaTitleEn,
    descriptionEs: topic.metaDescriptionEs,
    descriptionEn: topic.metaDescriptionEn,
    imageUrl: topic.image,
  });
}

export default async function LearningTopicPage({
  params,
}: {
  params: Promise<{ locale: string; tema: string }>;
}) {
  const { locale, tema } = await params;
  if (!isValidLocale(locale)) notFound();
  const topic = getLearningTopicBySlug(tema);
  if (!topic) notFound();

  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const destinations = await getPublicDestinations(locale);
  const matchingDestinations = topic.destinationSlugs
    .map((slug) => destinations.find((item) => item.slug === slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const matchingGames = topic.gameKeys
    .map((key) => GAME_CATALOG_BY_KEY[key])
    .filter(Boolean);
  const otherTopics = LEARNING_TOPICS.filter((item) => item.slug !== topic.slug).slice(0, 3);
  const pageUrl = `${SITE_URL}/${locale}/aprender/${topic.slug}`;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Learning guides' : 'Aprender', url: `${SITE_URL}/${locale}/aprender` },
    { name: isEn ? topic.headlineEn : topic.headlineEs, url: pageUrl },
  ]);

  const learningResourceSchema = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: isEn ? topic.headlineEn : topic.headlineEs,
    description: isEn ? topic.metaDescriptionEn : topic.metaDescriptionEs,
    url: pageUrl,
    image: `${SITE_URL}${topic.image}`,
    inLanguage: isEn ? 'en' : 'es',
    isAccessibleForFree: true,
    educationalLevel: isEn ? 'Early childhood and primary (ages 3 to 9)' : 'Infantil y primaria (3 a 9 años)',
    audience: {
      '@type': 'PeopleAudience',
      suggestedMinAge: 3,
      suggestedMaxAge: 9,
    },
    provider: {
      '@type': 'Organization',
      name: 'Las Aventuras de Curileta',
      url: SITE_URL,
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: topic.faqs.map((faq) => ({
      '@type': 'Question',
      name: isEn ? faq.questionEn : faq.questionEs,
      acceptedAnswer: {
        '@type': 'Answer',
        text: isEn ? faq.answerEn : faq.answerEs,
      },
    })),
  };

  return (
    <div className="dark min-h-screen bg-[#131209] px-5 pb-24 pt-page text-white sm:px-8 lg:px-12">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(learningResourceSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(faqSchema) }} />

      <article className="mx-auto max-w-5xl space-y-12">
        <div>
          <Link
            href={`/${locale}/aprender`}
            className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-emerald-300 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-emerald-200"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? 'All learning guides' : 'Todas las guías educativas'}</span>
          </Link>

          <header className="mt-6 grid gap-8 rounded-3xl border border-[#313131] bg-[#181818] p-6 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {isEn ? topic.eyebrowEn : topic.eyebrowEs}
              </p>
              <h1 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl">
                {isEn ? topic.headlineEn : topic.headlineEs}
              </h1>
              <p className="text-pretty text-base leading-7 text-slate-200">
                {isEn ? topic.leadEn : topic.leadEs}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={`/${locale}/juegos`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-950 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-300 active:scale-[0.98]"
                >
                  <GameController className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? 'Play free games' : 'Jugar gratis ahora'}</span>
                </Link>
                <Link
                  href={`/${locale}/descargables`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#313131] bg-[#272727] px-5 py-2 text-sm font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60"
                >
                  <span>{isEn ? 'Free printables' : 'Imprimibles gratis'}</span>
                </Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#313131] bg-[#1F1F1F]">
              <ContentImage
                src={topic.image}
                alt={isEn ? topic.imageAltEn : topic.imageAltEs}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </header>
        </div>

        <section className="space-y-4 rounded-3xl border border-[#313131] bg-[#1F1F1F] p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-white">
            {isEn ? 'Why this works for young explorers' : 'Por qué funciona tan bien de 3 a 9 años'}
          </h2>
          <p className="text-pretty text-base leading-7 text-slate-200">
            {isEn ? topic.introEn : topic.introEs}
          </p>
          <ul className="grid gap-3 pt-2 sm:grid-cols-3">
            {(isEn ? topic.benefitsEn : topic.benefitsEs).map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 rounded-2xl border border-[#313131] bg-[#181818] p-4 text-sm leading-6 text-slate-200">
                <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" weight="fill" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            {isEn ? 'Practical ideas by age group' : 'Ideas prácticas por edad'}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {topic.activities.map((activity) => (
              <div key={activity.titleEs} className="rounded-3xl border border-[#313131] bg-[#1F1F1F] p-6">
                <span className="inline-flex rounded-full bg-[#272727] px-3 py-1 text-xs font-semibold text-amber-300">
                  {isEn ? activity.ageEn : activity.ageEs}
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">
                  {isEn ? activity.titleEn : activity.titleEs}
                </h3>
                <p className="mt-2 text-pretty text-sm leading-6 text-slate-300">
                  {isEn ? activity.detailEn : activity.detailEs}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              {isEn ? 'Recommended free games' : 'Juegos gratuitos recomendados'}
            </h2>
            <Link href={`/${locale}/juegos`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200">
              <span>{isEn ? 'See all 12 games' : 'Ver los 12 juegos'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {matchingGames.map((game) => (
              <Link
                key={game.key}
                href={`/${locale}/juegos/${game.key}`}
                className="group overflow-hidden rounded-3xl border border-[#313131] bg-[#1F1F1F] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-emerald-400/60"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#181818]">
                  <ContentImage
                    src={game.image}
                    alt={isEn ? game.imageAltEn : game.imageAltEs}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-amber-300">{isEn ? game.ageEn : game.ageEs}</p>
                  <h3 className="mt-1 text-lg font-bold text-white">{isEn ? game.titleEn : game.titleEs}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{isEn ? game.skillEn : game.skillEs}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {matchingDestinations.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {isEn ? 'Related stops in the atlas' : 'Paradas del atlas relacionadas'}
              </h2>
              <Link href={`/${locale}/destinos`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{isEn ? 'Browse all destinations' : 'Ver todos los destinos'}</span>
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {matchingDestinations.map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/${locale}/destinos/${loc.slug}`}
                  className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-5 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60"
                >
                  <p className="text-xs font-semibold text-emerald-300">{loc.country[locale] || loc.country.es}</p>
                  <h3 className="mt-1 text-base font-bold text-white">{loc.name[locale] || loc.name.es}</h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-300">{loc.description[locale] || loc.description.es}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4 rounded-3xl border border-[#313131] bg-[#181818] p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-white">{isEn ? 'Frequently asked questions' : 'Preguntas frecuentes'}</h2>
          <div className="space-y-4">
            {topic.faqs.map((faq) => (
              <div key={faq.questionEs} className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-5">
                <h3 className="text-base font-bold text-white">{isEn ? faq.questionEn : faq.questionEs}</h3>
                <p className="mt-2 text-pretty text-sm leading-6 text-slate-300">{isEn ? faq.answerEn : faq.answerEs}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-3xl border border-[#313131] bg-[#1F1F1F] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              {isEn ? 'Continue the adventure offline' : 'Continúa la aventura en papel'}
            </p>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              {isEn ? 'The Adventures of Curileta: Around the World' : 'Las Aventuras de Curileta: La Vuelta al Mundo'}
            </h2>
            <p className="text-sm text-slate-300">
              {isEn
                ? '80 illustrated pages by Sweety Taless in paperback, hardcover and Kindle.'
                : '80 páginas ilustradas de Sweety Taless en tapa blanda, tapa dura y Kindle.'}
            </p>
          </div>
          <Link
            href={`/${locale}/libros/las-aventuras-de-curileta`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-950 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-300"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? 'View the book' : 'Ver el libro'}</span>
          </Link>
        </section>

        <nav aria-label={isEn ? 'More learning guides' : 'Más guías educativas'} className="space-y-4">
          <h2 className="text-xl font-bold text-white">{isEn ? 'Explore more guides' : 'Otras guías para explorar'}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {otherTopics.map((item) => (
              <Link
                key={item.slug}
                href={`/${locale}/aprender/${item.slug}`}
                className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-5 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-emerald-400/60"
              >
                <p className="text-xs font-semibold text-amber-300">{isEn ? item.eyebrowEn : item.eyebrowEs}</p>
                <p className="mt-1 text-base font-bold text-white">{isEn ? item.headlineEn : item.headlineEs}</p>
              </Link>
            ))}
          </div>
        </nav>
      </article>
    </div>
  );
}
