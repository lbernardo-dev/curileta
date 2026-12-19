import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Locale, isValidLocale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { serializeJsonForScript } from '@/lib/json-ld';

import dynamic from 'next/dynamic';
import { HeroScene } from '@/features/home/HeroScene';
import { SeasonalEventSectionWrapper } from '@/features/events/SeasonalEventSectionWrapper';
import { Globe3DSceneDynamic } from '@/features/home/Globe3DSceneDynamic';
import { BooksScene } from '@/features/home/BooksScene';
import { TaglineRevealSection } from '@/features/home/TaglineRevealSection';
import { HomeFaqSection } from '@/features/home/HomeFaqSection';
import { LandingSeoUniverseIndex } from '@/features/home/LandingSeoUniverseIndex';
import { ScrollDepthTracker } from '@/features/home/ScrollDepthTracker';
import { ScrollProgressBar } from '@/components/ScrollProgressBar';
import { Reveal } from '@/features/home/Reveal';
import {
  generateSeriesSchema,
  generateCharactersItemListSchema,
  generateDestinationsItemListSchema,
} from '@curileta/seo';

const AdventureRadar = dynamic(
  () => import('@/features/home/AdventureRadar').then((mod) => mod.AdventureRadar),
  { ssr: true }
);
const LettersScene = dynamic(
  () => import('@/features/home/LettersScene').then((mod) => mod.LettersScene),
  { ssr: true }
);
const CharacterHubScene = dynamic(
  () => import('@/features/home/CharacterHubScene').then((mod) => mod.CharacterHubScene),
  { ssr: true }
);
const HomeVideoShowcase = dynamic(
  () => import('@/features/home/HomeVideoShowcase').then((mod) => mod.HomeVideoShowcase),
  { ssr: true }
);
const WallpapersScene = dynamic(
  () => import('@/features/wallpapers/WallpapersScene').then((mod) => mod.WallpapersScene),
  { ssr: true }
);
const GrowingUniverseScene = dynamic(
  () => import('@/features/home/GrowingUniverseScene').then((mod) => mod.GrowingUniverseScene),
  { ssr: true }
);
const CollaborationsScene = dynamic(
  () => import('@/features/home/CollaborationsScene').then((mod) => mod.CollaborationsScene),
  { ssr: true }
);
const ClosingScene = dynamic(
  () => import('@/features/home/ClosingScene').then((mod) => mod.ClosingScene),
  { ssr: true }
);
import { cmsProvider } from '@/lib/cms';
import { getImageFrameSettings } from '@/lib/image-frame-settings.server';
import { resolveYouTubeChannelSettings } from '@/lib/youtube-channel-settings.server';
import { getBookCatalogSettings } from '@/lib/book-catalog.server';
import { getLatestBooks, mergeBookCatalog } from '@/lib/book-catalog';
import { getCharacterFavoriteRankings } from '@/lib/character-favorites.server';
import { CharacterFavoritesProvider } from '@/components/CharacterFavoritesProvider';
import { getUpcomingEpisodeCharacterSlugs } from '@/lib/upcoming-episode-characters.server';
import { resolveHomepageSections } from '@/lib/homepage-sections';
import { AuthorLandingFeature } from '@/features/home/AuthorLandingFeature';
import { getAuthorPages } from '@/lib/author-pages.server';
import { getRequestTimestamp } from '@/lib/request-time.server';
import { getLandingLetters } from '@/lib/letters';
import { getPublicDestinations } from '@/lib/destinations.server';
import { getPublishedCharacterMasks } from '@/lib/character-masks.server';
import { getPublishedEventPrintables } from '@/lib/event-printables.server';
import { listPublicDownloadables } from '@/lib/downloadables.server';
import { listPublicSeasonalRiddles } from '@/lib/riddles.server';
import { HomeDownloadablesSection } from '@/features/home/HomeDownloadablesSection';
import { HomeGamesPromoSection } from '@/features/home/HomeGamesPromoSection';
import { HomeRiddlesSection } from '@/features/home/HomeRiddlesSection';
import { HomeUpcomingEpisodeSection } from '@/features/home/HomeUpcomingEpisodeSection';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEn = locale === 'en';
  const baseUrl = siteUrl.replace(/\/$/, '');
  const socialImageUrl = `${baseUrl}/images/hero/curileta-og-1200x630.jpg`;

  const activeLocale: Locale = locale === 'en' ? 'en' : 'es';
  const [characters, locations] = await Promise.all([
    cmsProvider.getCharacters(activeLocale),
    getPublicDestinations(activeLocale),
  ]);
  const charNames = characters.map((c) => c.name);
  const locationNames = locations.map((l) => l.name[activeLocale] || l.name.es);
  const countryNames = Array.from(new Set(locations.map((l) => l.country[activeLocale] || l.country.es)));

  const title = isEn
    ? 'Curileta — Spanish Animated Series, World Travel & Children’s Books | Official Site'
    : 'Curileta — Serie Animada Española, Viajes por el Mundo y Libros Infantiles | Web Oficial';
  const description = isEn
    ? `Official website of Curileta: original Spanish animated series and world adventure books. Follow Curileta, Pompon, ${charNames.slice(0, 4).join(', ')} and friends across ${countryNames.slice(0, 5).join(', ')} and the five continents.`
    : `Web oficial de Curileta: serie animada española original y libros infantiles de aventuras. Sigue a Curileta, Pompón, ${charNames.slice(0, 4).join(', ')} y todos sus amigos en sus viajes por ${countryNames.slice(0, 5).join(', ')} y los cinco continentes.`;

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: isEn
      ? [
          'Curileta',
          'Spanish animated series',
          'Curileta series',
          'animated series for kids',
          'children animated series',
          'Curileta Adventures',
          'world travel cartoon',
          'geography for kids',
          'family animation',
          'Curileta episodes',
          'children adventure books',
          'Pompon',
          ...charNames,
          ...countryNames,
          ...locationNames.slice(0, 15),
        ]
      : [
          'Curileta',
          'serie animada española',
          'serie animada infantil',
          'serie de animación española',
          'dibujos animados en español',
          'Las Aventuras de Curileta',
          'viajes por el mundo para niños',
          'geografía para niños',
          'serie animada para niños',
          'episodios de Curileta',
          'dibujos animados infantiles',
          'canciones infantiles Curileta',
          'libros infantiles de aventuras',
          'Pompón',
          ...charNames,
          ...charNames.map((name) => `personaje ${name} Curileta`),
          ...countryNames,
          ...locationNames.slice(0, 15),
        ],
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages: {
        es: `${baseUrl}/es`,
        en: `${baseUrl}/en`,
        'es-ES': `${baseUrl}/es`,
        'en-US': `${baseUrl}/en`,
        'x-default': `${baseUrl}/es`,
      },
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${baseUrl}/${locale}`,
      siteName: isEn ? 'Curileta Adventures' : 'Las Aventuras de Curileta',
      images: [
        {
          url: socialImageUrl,
          width: 1200,
          height: 630,
          alt: isEn
            ? 'Curileta - Animated Series and Books Official Website'
            : 'Curileta - Serie Animada y Libros Oficiales',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [socialImageUrl],
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;

  const [
    locations,
    characters,
    books,
    letters,
    milestones,
    videos,
    wallpapers,
    activeEvent,
    universeRoadmap,
    collaborations,
    settings,
    imageFrames,
    characterRankings,
    upcomingCharacterSlugs,
    bookCatalogSettings,
    authorPages,
    characterMasks,
    downloadables,
    seasonalRiddles,
  ] = await Promise.all([
    getPublicDestinations(locale),
    cmsProvider.getCharacters(locale),
    cmsProvider.getBooks(locale),
    cmsProvider.getLetters(locale),
    cmsProvider.getNarrativeMilestones(locale),
    cmsProvider.getVideos(locale),
    cmsProvider.getWallpapers(locale),
    cmsProvider.getActiveEvent(locale),
    cmsProvider.getUniverseRoadmap(locale),
    cmsProvider.getCollaborations(locale),
    cmsProvider.getSiteSettings(locale),
    getImageFrameSettings(),
    getCharacterFavoriteRankings(locale),
    getUpcomingEpisodeCharacterSlugs(),
    getBookCatalogSettings(),
    getAuthorPages(),
    getPublishedCharacterMasks(),
    listPublicDownloadables({ locale }),
    listPublicSeasonalRiddles(),
  ]);

  const displayBooks = mergeBookCatalog(books, bookCatalogSettings);
  const eventPrintables = activeEvent ? await getPublishedEventPrintables(activeEvent.id) : [];
  const landingLetters = getLandingLetters(letters);
  const featuredBooks = getLatestBooks(displayBooks, bookCatalogSettings.featuredBookSlugs, 3);
  const storyRoute = books.find((book) => book.slug === 'las-aventuras-de-curileta')?.locations || [];
  const routeIndex = (location: (typeof locations)[number]) => {
    const index = storyRoute.findIndex((id) => id === location.id || id === location.slug);
    return index < 0 ? storyRoute.length : index;
  };
  const orderedLocations = locations.slice().sort((left, right) => routeIndex(left) - routeIndex(right));

  const resolvedChannelSettings = await resolveYouTubeChannelSettings(settings);
  const currentTimestamp = getRequestTimestamp();
  const publishedBooksCount = books.filter(
    (book) => Date.parse(`${book.publicationDate}T23:59:59.999Z`) <= currentTimestamp
  ).length;
  const amazonCountry = null;

  const upcomingCharacters = upcomingCharacterSlugs
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter((character): character is (typeof characters)[number] => Boolean(character));

  const configuredSections = resolveHomepageSections(settings.homepageSections);
  const sectionConfigByKey = new Map(configuredSections.map((s) => [s.key, s]));

  const sectionComponents = {
    hero: <HeroScene locale={locale as Locale} settings={settings} publishedBooksCount={publishedBooksCount} />,
    seasonalEvent: <SeasonalEventSectionWrapper locale={locale as Locale} event={activeEvent} masks={characterMasks} printables={eventPrintables} />,
    taglineReveal: <TaglineRevealSection locale={locale as Locale} />,
    globe: <Globe3DSceneDynamic locale={locale as Locale} locations={orderedLocations} milestones={milestones} />,
    radar: <AdventureRadar locale={locale as Locale} locations={locations} milestones={milestones} />,
    letters: <LettersScene locale={locale as Locale} letters={landingLetters} />,
    gamesPromo: <HomeGamesPromoSection locale={locale as Locale} />,
    characters: (
      <CharacterHubScene
        locale={locale as Locale}
        characters={characters}
        upcomingCharacters={upcomingCharacters}
        rankingOnly={true}
      />
    ),
    books: (
      <BooksScene locale={locale as Locale} books={featuredBooks} amazonCountry={amazonCountry} imageFrames={imageFrames} currentTimestamp={currentTimestamp}>
        <AuthorLandingFeature locale={locale as Locale} authors={authorPages} books={displayBooks} compact />
      </BooksScene>
    ),
    videos: (
      <HomeVideoShowcase
        locale={locale as Locale}
        videos={videos}
        settings={resolvedChannelSettings}
        sectionConfig={sectionConfigByKey.get('videos')}
      />
    ),
    downloadables: (
      <HomeDownloadablesSection
        locale={locale as Locale}
        items={downloadables}
        sectionConfig={sectionConfigByKey.get('downloadables')}
      />
    ),
    riddles: (
      <HomeRiddlesSection
        locale={locale as Locale}
        riddles={seasonalRiddles}
        sectionConfig={sectionConfigByKey.get('riddles')}
      />
    ),
    upcomingEpisode: (
      <HomeUpcomingEpisodeSection
        locale={locale as Locale}
        titleEs={sectionConfigByKey.get('upcomingEpisode')?.titleEs}
        titleEn={sectionConfigByKey.get('upcomingEpisode')?.titleEn}
      />
    ),
    wallpapers: <WallpapersScene locale={locale as Locale} wallpapers={wallpapers} embedded />,
    roadmap: <GrowingUniverseScene locale={locale as Locale} items={universeRoadmap} />,
    collaborations: <CollaborationsScene locale={locale as Locale} collaborations={collaborations} />,
    seoUniverse: <LandingSeoUniverseIndex locale={locale as Locale} characters={characters} locations={locations} />,
    faq: <HomeFaqSection locale={locale as Locale} nonce={nonce} />,
    closing: <ClosingScene locale={locale as Locale} />,
  };
  const seriesSchema = generateSeriesSchema({
    siteUrl,
    inLanguage: locale,
    trailerUrl: resolvedChannelSettings.youtubeChannelUrl,
    characters: characters.map((c) => ({
      name: c.name,
      slug: c.slug,
      description: c.shortDescription?.[locale] || c.shortDescription?.es || c.name,
      image: c.mainImage?.url,
    })),
    locations: locations.map((l) => ({
      name: l.name?.[locale] || l.name?.es || l.slug,
      country: l.country?.[locale] || l.country?.es || '',
      slug: l.slug,
      description: l.description?.[locale] || l.description?.es,
    })),
    keywords: [
      'Curileta',
      'serie animada española',
      'serie infantil animada',
      'viajes por el mundo',
      ...characters.map((c) => c.name),
      ...locations.map((l) => l.country?.[locale] || l.country?.es || ''),
    ],
  });

  const charactersListSchema = generateCharactersItemListSchema(
    characters.map((c) => ({
      name: c.name,
      slug: c.slug,
      description: c.shortDescription?.[locale] || c.shortDescription?.es,
    })),
    siteUrl,
    locale
  );

  const destinationsListSchema = generateDestinationsItemListSchema(
    locations.map((l) => ({
      name: l.name?.[locale] || l.name?.es || l.slug,
      country: l.country?.[locale] || l.country?.es || '',
      slug: l.slug,
    })),
    siteUrl,
    locale
  );

  return (
    <CharacterFavoritesProvider locale={locale as Locale} initialRankings={characterRankings}>
      <article className="landing-dark dark relative flex w-full flex-col">
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonForScript(seriesSchema) }}
        />
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonForScript(charactersListSchema) }}
        />
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonForScript(destinationsListSchema) }}
        />
        <ScrollProgressBar />
        <ScrollDepthTracker />
        {configuredSections
          .filter((section) => section.visible && section.key in sectionComponents)
          .map((section, idx) => (
            <React.Fragment key={section.key}>
              {section.key === 'hero' ? (
                <div data-home-section={section.key} className="contents">
                  {sectionComponents[section.key as keyof typeof sectionComponents]}
                </div>
              ) : (
                <Reveal delay={Math.min(idx * 40, 160)}>
                  <div data-home-section={section.key} className="contents">
                    {sectionComponents[section.key as keyof typeof sectionComponents]}
                  </div>
                </Reveal>
              )}
            </React.Fragment>
          ))}
      </article>
    </CharacterFavoritesProvider>
  );
}
