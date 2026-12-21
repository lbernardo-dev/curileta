import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { generateBreadcrumbSchema } from '@curileta/seo';
import { GAME_CATALOG_BY_KEY } from '@/features/games/gameCatalog';
import { GAME_KEYS, type GameKey } from '@/features/games/gameProgress';
import { ImmersiveGamePlayer } from '@/features/games/ImmersiveGamePlayer';
import Link from 'next/link';
import { GAME_CATALOG } from '@/features/games/gameCatalog';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

function isGameKey(value: string): value is GameKey {
  return (GAME_KEYS as readonly string[]).includes(value);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; gameId: string }>;
}): Promise<Metadata> {
  const { locale, gameId } = await params;
  if (!isValidLocale(locale) || !isGameKey(gameId)) {
    return {};
  }
  const catalog = GAME_CATALOG_BY_KEY[gameId];
  return buildPageMetadata({
    locale,
    path: `/juegos/${gameId}`,
    titleEs: `${catalog.titleEs} — Juego gratis`,
    titleEn: `${catalog.titleEn} — Free game`,
    descriptionEs: `${catalog.descriptionEs} Juego infantil gratis sin registro para ${catalog.ageEs}, con ${catalog.characterName}. ${catalog.levels} niveles, estrellas y progreso guardado en el dispositivo.`,
    descriptionEn: `${catalog.descriptionEn} Free kids game without registration for ${catalog.ageEn}, with ${catalog.characterName}. ${catalog.levels} levels, stars and progress saved on the device.`,
    imageUrl: catalog.image,
  });
}

export default async function ImmersiveGamePage({
  params,
}: {
  params: Promise<{ locale: string; gameId: string }>;
}) {
  const { locale, gameId } = await params;
  if (!isValidLocale(locale) || !isGameKey(gameId)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;

  const isEn = locale === 'en';
  const catalog = GAME_CATALOG_BY_KEY[gameId];
  const related = GAME_CATALOG.filter((game) => game.key !== gameId && game.category === catalog.category).slice(0, 3);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Games' : 'Juegos', url: `${SITE_URL}/${locale}/juegos` },
    { name: isEn ? catalog.titleEn : catalog.titleEs, url: `${SITE_URL}/${locale}/juegos/${gameId}` },
  ]);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: isEn ? catalog.titleEn : catalog.titleEs,
    description: isEn ? catalog.descriptionEn : catalog.descriptionEs,
    url: `${SITE_URL}/${locale}/juegos/${gameId}`,
    image: `${SITE_URL}${catalog.image}`,
    inLanguage: isEn ? 'en' : 'es',
    gamePlatform: 'Web browser',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 9 },
    author: { '@type': 'Organization', name: 'Las Aventuras de Curileta', url: SITE_URL },
  };
  return (
    <div className="dark bg-[#07140f] text-white">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(schema) }} />
      <ImmersiveGamePlayer gameId={gameId} locale={locale as Locale} />
      <section className="bg-[#07140f] px-5 pb-16 text-white sm:px-8">
        <div className="mx-auto max-w-6xl rounded-3xl border border-[#1f3a2e] bg-[#0c2018] p-6">
          <h2 className="font-display text-xl font-bold">{isEn ? `About ${catalog.titleEn}` : `Sobre ${catalog.titleEs}`}</h2>
          <p className="mt-2 text-sm leading-6 text-emerald-100/80">
            {isEn ? catalog.descriptionEn : catalog.descriptionEs} {isEn ? catalog.objectiveEn : catalog.objectiveEs}. {isEn ? catalog.scoringTipEn : catalog.scoringTipEs}.
          </p>
          {related.length > 0 && (
            <nav aria-label={isEn ? 'Related games' : 'Juegos relacionados'} className="mt-4 flex flex-wrap gap-2">
              {related.map((game) => (
                <Link key={game.key} href={`/${locale}/juegos/${game.key}`} className="inline-flex min-h-11 items-center rounded-full border border-[#2a4a3b] px-4 text-sm font-bold text-emerald-100 hover:border-emerald-400">
                  {isEn ? game.titleEn : game.titleEs}
                </Link>
              ))}
              <Link href={`/${locale}/juegos`} className="inline-flex min-h-11 items-center rounded-full bg-emerald-400 px-4 text-sm font-bold text-slate-950">
                {isEn ? 'All free games' : 'Todos los juegos gratis'}
              </Link>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
