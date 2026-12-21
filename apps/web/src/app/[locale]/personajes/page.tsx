import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { Locale, isValidLocale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { cmsProvider } from '@/lib/cms';
import { CharacterHubScene } from '@/features/home/CharacterHubScene';
import { Sparkles, ArrowRight, Compass, Download, Users } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';
import { CharacterFavoritesProvider, FavoriteLeaderboard } from '@/components/CharacterFavoritesProvider';
import { getCharacterFavoriteRankings } from '@/lib/character-favorites.server';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/personajes',
    titleEs: 'Personajes y animales de cuentos de viajes para niños',
    titleEn: 'Animal friends and characters from kids travel stories',
    descriptionEs: 'Conoce a los 19 personajes exploradores de Curileta: animales de distintos países con fichas, curiosidades, habilidades y valores de amistad.',
    descriptionEn: 'Meet 19 explorer characters from Curileta: animal friends from around the world with profiles, facts, skills and friendship values.',
  });
}

export default async function CharactersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const nonce = (await headers()).get('x-nonce') || undefined;
  const [characters, rankings] = await Promise.all([
    cmsProvider.getCharacters(locale),
    getCharacterFavoriteRankings(locale),
  ]);
  const isEn = locale === 'en';
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Characters' : 'Personajes', url: `${SITE_URL}/${locale}/personajes` },
  ]);
  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Curileta Characters & Friends' : 'Personajes y amigos de Curileta',
    description: isEn
      ? 'Meet Curileta, Pompon, and their explorer friends in their individual profiles.'
      : 'Conoce a Curileta, Pompón y sus amigos exploradores en sus fichas individuales.',
    url: `${SITE_URL}/${locale}/personajes`,
    items: characters.map((char) => ({
      name: char.name,
      url: `${SITE_URL}/${locale}/personajes/${char.slug}`,
      description: char.shortDescription[locale] || char.shortDescription.es,
      image: char.mainImage?.url
        ? (char.mainImage.url.startsWith('http') ? char.mainImage.url : `${SITE_URL}${char.mainImage.url}`)
        : undefined,
    })),
  });

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen transition-colors duration-300">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      {/* Cabecera de la sección */}
      <div className="pt-page pb-4 px-4">
        <InteriorPageHero
          icon={<Users className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? `The explorers’ gathering · ${characters.length} characters` : `La gran alianza de exploradores · ${characters.length} personajes`}
          eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
          title={isEn ? 'Meet Curileta’s' : 'Conoce a los'}
          accentTitle={isEn ? 'explorer friends.' : 'personajes del viaje.'}
          description={isEn
            ? 'Every journey brings new friends and things to learn. Explore their profiles, discover what they carry and open their story pages.'
            : 'Cada travesía suma nuevas amistades y cosas que aprender. Explora sus fichas, descubre qué llevan en sus mochilas y abre sus historias.'}
          className="mb-6 sm:mb-8"
        >
          <Link
            href={`/${locale}/fondos`}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-white px-5 py-2.5 text-xs font-bold text-emerald-700 shadow-md transition-colors hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            <span>{isEn ? 'Explore wallpapers' : 'Ver fondos de pantalla'}</span>
          </Link>
        </InteriorPageHero>
      </div>

      <CharacterFavoritesProvider locale={locale as Locale} initialRankings={rankings}>
        <FavoriteLeaderboard
          locale={locale as Locale}
          characters={characters.map((character) => ({ slug: character.slug, name: character.name, image: character.mainImage.url }))}
        />

        {/* Hub Interactivo 3D con filtrado y pasaporte */}
        <CharacterHubScene locale={locale as Locale} characters={characters} hideHeader={true} hideLeaderboard={true} />

      {/* Directorio de enlaces directos a cada ficha individual */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 pt-12 border-t border-slate-200 dark:border-slate-900">
        <div className="flex items-center gap-2 mb-6">
          <Compass className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
          <h2 className="text-xl font-black text-slate-900 dark:text-white">{isEn ? 'Character directory' : 'Directorio de personajes'}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {characters.map((c) => (
            <Link
              key={c.id}
              href={`/${locale}/personajes/${c.slug}`}
              className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 text-left transition-all group flex flex-col justify-between shadow-sm hover:shadow-md"
            >
              <div>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold block uppercase">
                  {c.id}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-amber-300 transition-colors block mt-0.5 leading-snug">
                  {c.name}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white">
                <span>{isEn ? 'View profile' : 'Ver ficha'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>
      </CharacterFavoritesProvider>
    </div>
  );
}
