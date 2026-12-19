import type { SiteSettings } from '@curileta/cms';

export const HOMEPAGE_BLOCK_DEFINITIONS = [
  { key: 'hero', order: 0, defaultVisible: true, labelEs: 'Hero vídeo destacado', labelEn: 'Featured hero video' },
  { key: 'seasonalEvent', order: 1, defaultVisible: true, labelEs: 'Evento de temporada', labelEn: 'Seasonal event' },
  { key: 'taglineReveal', order: 2, defaultVisible: true, labelEs: 'Lema animado (Tagline Reveal)', labelEn: 'Tagline Reveal' },
  { key: 'videos', order: 3, defaultVisible: true, labelEs: 'Vídeos de YouTube', labelEn: 'YouTube videos' },
  { key: 'playlists', order: 4, defaultVisible: false, labelEs: 'Playlists del canal', labelEn: 'Channel playlists' },
  { key: 'globe', order: 5, defaultVisible: true, labelEs: 'Globo 3D y destinos', labelEn: '3D Globe & destinations' },
  { key: 'radar', order: 6, defaultVisible: false, labelEs: 'Radar de aventuras', labelEn: 'Adventure radar' },
  { key: 'characters', order: 7, defaultVisible: true, labelEs: 'Personajes', labelEn: 'Characters' },
  { key: 'books', order: 8, defaultVisible: true, labelEs: 'Libro oficial (Amazon)', labelEn: 'Official book (Amazon)' },
  { key: 'downloadables', order: 9, defaultVisible: false, labelEs: 'Descargables gratuitos', labelEn: 'Free downloadables' },
  { key: 'riddles', order: 10, defaultVisible: false, labelEs: 'Acertijos de temporada', labelEn: 'Seasonal riddles' },
  { key: 'gallery', order: 11, defaultVisible: false, labelEs: 'Galería de arte', labelEn: 'Art gallery' },
  { key: 'upcomingEpisode', order: 12, defaultVisible: false, labelEs: 'Próximo episodio', labelEn: 'Upcoming episode' },
  { key: 'letters', order: 13, defaultVisible: true, labelEs: 'Cartas a Pompón', labelEn: 'Letters to Pompon' },
  { key: 'gamesPromo', order: 14, defaultVisible: true, labelEs: 'Zona de juegos con Pompón', labelEn: 'Games zone with Pompón' },
  { key: 'wallpapers', order: 15, defaultVisible: false, labelEs: 'Fondos de pantalla', labelEn: 'Wallpapers' },
  { key: 'roadmap', order: 16, defaultVisible: false, labelEs: 'Hoja de ruta del universo', labelEn: 'Universe roadmap' },
  { key: 'collaborations', order: 17, defaultVisible: false, labelEs: 'Colaboraciones', labelEn: 'Collaborations' },
  { key: 'seoUniverse', order: 18, defaultVisible: false, labelEs: 'Índice SEO del universo', labelEn: 'Universe SEO index' },
  { key: 'faq', order: 19, defaultVisible: true, labelEs: 'Preguntas frecuentes', labelEn: 'FAQ' },
  { key: 'closing', order: 20, defaultVisible: true, labelEs: 'Cierre y llamada a la acción', labelEn: 'Closing CTA' },
] as const;

export type HomepageSectionKey = (typeof HOMEPAGE_BLOCK_DEFINITIONS)[number]['key'];

export interface ResolvedHomepageSection {
  key: HomepageSectionKey;
  visible: boolean;
  order: number;
  titleEs?: string;
  titleEn?: string;
  ctaLabelEs?: string;
  ctaLabelEn?: string;
  ctaHref?: string;
}

type ConfiguredSection = NonNullable<SiteSettings['homepageSections']>[number] & {
  titleEs?: string;
  titleEn?: string;
  ctaLabelEs?: string;
  ctaLabelEn?: string;
  ctaHref?: string;
};

export function resolveHomepageSections(
  configured?: SiteSettings['homepageSections'] | ResolvedHomepageSection[],
): ResolvedHomepageSection[] {
  const knownKeys = new Set<HomepageSectionKey>(HOMEPAGE_BLOCK_DEFINITIONS.map(({ key }) => key));
  const configuredByKey = new Map<HomepageSectionKey, ConfiguredSection>();
  const hasLegacyStorySection = (configured as Array<{ key: string }> | undefined)?.some((section) => section.key === 'story') ?? false;

  for (const section of (configured || []) as ConfiguredSection[]) {
    const key = section.key as HomepageSectionKey;
    if (knownKeys.has(key) && !configuredByKey.has(key)) {
      configuredByKey.set(key, section);
    }
  }

  const expandedSectionKeys = ['wallpapers', 'roadmap', 'collaborations', 'seoUniverse'] as const;
  const hasUnreducedExpandedLayout = expandedSectionKeys.every((key) => configuredByKey.get(key)?.visible === true);
  const useReducedDefaults = hasLegacyStorySection || hasUnreducedExpandedLayout;

  return HOMEPAGE_BLOCK_DEFINITIONS
    .map((fallback) => {
      const section = useReducedDefaults ? undefined : configuredByKey.get(fallback.key);
      const configuredOrder = section?.order;
      return {
        key: fallback.key,
        visible: section ? section.visible !== false : fallback.defaultVisible,
        order: typeof configuredOrder === 'number' && Number.isFinite(configuredOrder) ? configuredOrder : fallback.order,
        fallbackOrder: fallback.order,
        ...(section?.titleEs ? { titleEs: section.titleEs } : {}),
        ...(section?.titleEn ? { titleEn: section.titleEn } : {}),
        ...(section?.ctaLabelEs ? { ctaLabelEs: section.ctaLabelEs } : {}),
        ...(section?.ctaLabelEn ? { ctaLabelEn: section.ctaLabelEn } : {}),
        ...(section?.ctaHref ? { ctaHref: section.ctaHref } : {}),
      };
    })
    .sort((left, right) => left.order - right.order || left.fallbackOrder - right.fallbackOrder)
    .map(({ fallbackOrder: _fallbackOrder, ...rest }) => {
      void _fallbackOrder;
      return rest;
    });
}
