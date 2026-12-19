import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { GAME_CATALOG_BY_KEY } from '@/features/games/gameCatalog';
import { GAME_KEYS, type GameKey } from '@/features/games/gameProgress';
import { ImmersiveGamePlayer } from '@/features/games/ImmersiveGamePlayer';
import { buildPageMetadata } from '@/lib/seo-metadata';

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
    titleEs: `${catalog.titleEs} | Juegos de Curileta`,
    titleEn: `${catalog.titleEn} | Curileta Games`,
    descriptionEs: catalog.descriptionEs,
    descriptionEn: catalog.descriptionEn,
  });
}

export default async function ImmersiveGamePage({
  params,
}: {
  params: Promise<{ locale: string; gameId: string }>;
}) {
  const { locale, gameId } = await params;
  if (!isValidLocale(locale) || !isGameKey(gameId)) notFound();

  return <ImmersiveGamePlayer gameId={gameId} locale={locale as Locale} />;
}
