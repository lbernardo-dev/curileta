import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { generateBreadcrumbSchema } from '@curileta/seo';
import { Gamepad2, Sparkles } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';
import Link from 'next/link';
import { GamesHub } from '@/features/games/GamesHub';
import { GAME_CATALOG } from '@/features/games/gameCatalog';
import { SITE_URL } from '@/lib/site-identity';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/juegos',
    titleEs: 'Juegos infantiles gratis sin registro | Curileta',
    titleEn: 'Free Kids Games Without Registration | Curileta',
    descriptionEs: '12 juegos infantiles gratis para niños de 3 a 9 años: laberintos, letras, palabras, números, geografía, memoria y música. Sin registro y con progreso guardado en el dispositivo.',
    descriptionEn: '12 free kids games for ages 3 to 9: mazes, letters, words, numbers, geography, memory and music. No registration, progress saved on the device.',
  });
}

export default async function GamesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Games' : 'Juegos', url: `${SITE_URL}/${locale}/juegos` },
  ]);
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: isEn ? 'Free Curileta kids games' : 'Juegos infantiles gratis de Curileta',
    numberOfItems: GAME_CATALOG.length,
    itemListElement: GAME_CATALOG.map((game, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: isEn ? game.titleEn : game.titleEs,
      url: `${SITE_URL}/${locale}/juegos/${game.key}`,
    })),
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: isEn ? 'Are Curileta games free and without registration?' : '¿Los juegos de Curileta son gratis y sin registro?',
        acceptedAnswer: { '@type': 'Answer', text: isEn ? 'Yes. All 12 games are free, need no account and save progress only on this device.' : 'Sí. Los 12 juegos son gratis, no necesitan cuenta y guardan el progreso solo en este dispositivo.' },
      },
      {
        '@type': 'Question',
        name: isEn ? 'What ages are the games for?' : '¿Para qué edades son los juegos?',
        acceptedAnswer: { '@type': 'Answer', text: isEn ? 'They are designed for ages 3 to 9, with Explorer, Adventurer and Expert difficulty.' : 'Están pensados para niños de 3 a 9 años, con dificultad Explorador, Aventurero y Experto.' },
      },
    ],
  };

  return (
    <div className="dark min-h-screen bg-[#0c1d17] px-5 pb-24 pt-page text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <InteriorPageHero
          icon={<Gamepad2 className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Play & learn without registration' : 'Juega y aprende sin registro'}
          eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
          title={isEn ? 'Curileta’s' : 'Zona de juegos'}
          accentTitle={isEn ? 'adventure games.' : 'de Curileta.'}
          description={isEn
            ? 'Progress level by level through mazes, letter tracing, word & sentence puzzles, colors, numbers, geography and arcade flight.'
            : 'Avanza nivel a nivel con laberintos, trazos de letras, armar palabras y oraciones, colores, números, geografía y vuelo arcade.'}
        />

        <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
        <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(itemList) }} />
        <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(faq) }} />
        <GamesHub locale={locale as Locale} />

        <section aria-labelledby="games-guide-title" className="mt-12 rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-6 sm:p-8">
          <h2 id="games-guide-title" className="font-display text-2xl font-bold text-white">
            {isEn ? 'Free educational games for ages 3 to 9' : 'Juegos educativos gratis para niños de 3 a 9 años'}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-emerald-100/80">
            {isEn
              ? 'Each game practices one clear skill with a real Curileta friend, short sessions, stars and transparent scoring. No account, no chat and no personal data.'
              : 'Cada juego practica una habilidad clara con un amigo real de Curileta, sesiones cortas, estrellas y puntuación transparente. Sin cuenta, sin chat y sin datos personales.'}
          </p>
          <nav aria-label={isEn ? 'All games' : 'Todos los juegos'} className="mt-5">
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {GAME_CATALOG.map((game) => (
                <li key={game.key}>
                  <Link href={`/${locale}/juegos/${game.key}`} className="block rounded-2xl border border-[#244236] bg-[#091812] px-4 py-3 text-sm font-bold text-emerald-100 transition hover:border-emerald-400">
                    {isEn ? game.titleEn : game.titleEs}
                    <span className="mt-0.5 block text-xs font-semibold text-emerald-200/70">{isEn ? game.skillEn : game.skillEs} · {game.levels} {isEn ? 'levels' : 'niveles'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div><h3 className="font-bold text-white">{isEn ? 'Are they free and without registration?' : '¿Son gratis y sin registro?'}</h3><p className="mt-1 text-sm text-emerald-100/75">{isEn ? 'Yes. Progress, stars and favorites stay on this device.' : 'Sí. El progreso, las estrellas y los favoritos quedan en este dispositivo.'}</p></div>
            <div><h3 className="font-bold text-white">{isEn ? 'How does scoring work?' : '¿Cómo funciona la puntuación?'}</h3><p className="mt-1 text-sm text-emerald-100/75">{isEn ? 'Finishing earns base points. Accuracy, clean levels and extra goals add bonuses; speed is never required.' : 'Terminar da puntos base. La precisión, el nivel limpio y los objetivos extra suman bonus; la velocidad nunca es obligatoria.'}</p></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 border-t border-[#1f3a2e] pt-5">
            <Link href={`/${locale}/aprender/juegos-educativos-sin-registro`} className="inline-flex min-h-10 items-center rounded-full border border-[#2a4a3b] px-4 text-xs font-semibold text-emerald-100 transition hover:border-emerald-400">
              {isEn ? 'Guide to educational games' : 'Guía de juegos educativos'}
            </Link>
            <Link href={`/${locale}/aprender/geografia-para-ninos`} className="inline-flex min-h-10 items-center rounded-full border border-[#2a4a3b] px-4 text-xs font-semibold text-emerald-100 transition hover:border-emerald-400">
              {isEn ? 'Geography for kids' : 'Geografía para niños'}
            </Link>
            <Link href={`/${locale}/aprender/lectura-y-letras`} className="inline-flex min-h-10 items-center rounded-full border border-[#2a4a3b] px-4 text-xs font-semibold text-emerald-100 transition hover:border-emerald-400">
              {isEn ? 'Letters and reading' : 'Lectura y letras'}
            </Link>
            <Link href={`/${locale}/aprender`} className="inline-flex min-h-10 items-center rounded-full bg-emerald-400 px-4 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300">
              {isEn ? 'All learning guides' : 'Todas las guías educativas'}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
