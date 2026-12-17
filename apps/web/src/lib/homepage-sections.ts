import type { SiteSettings } from '@curileta/cms';

export const HOMEPAGE_BLOCK_DEFINITIONS = [
  { key: 'hero', order: 0, defaultVisible: true, labelEs: 'Hero vídeo destacado', labelEn: 'Featured hero video' },
  { key: 'seasonalEvent', order: 1, defaultVisible: true, labelEs: 'Evento de temporada', labelEn: 'Seasonal event' },
  { key: 'videos', order: 2, defaultVisible: true, labelEs: 'Aventuras en YouTube', labelEn: 'Adventures on YouTube' },
  { key: 'globe', order: 3, defaultVisible: true, labelEs: 'Mundo 3D para explorar', labelEn: '3D World to Explore' },
  { key: 'books', order: 4, defaultVisible: true, labelEs: 'Tarjetas 3D y Libro Oficial', labelEn: 'Character Cards & Book' },
  { key: 'downloadables', order: 5, defaultVisible: true, labelEs: 'Descargables gratuitos', labelEn: 'Free printables' },
  { key: 'taglineReveal', order: 6, defaultVisible: false, labelEs: 'Lema animado (Tagline Reveal)', labelEn: 'Tagline Reveal' },
  { key: 'characters', order: 7, defaultVisible: false, labelEs: 'Podio de personajes', labelEn: 'Characters podium' },
  { key: 'letters', order: 8, defaultVisible: false, labelEs: 'Cartas a Pompón', labelEn: 'Letters to Pompon' },
  { key: 'riddles', order: 9, defaultVisible: false, labelEs: 'Acertijos de temporada', labelEn: 'Seasonal riddles' },
  { key: 'upcomingEpisode', order: 10, defaultVisible: false, labelEs: 'Próximo episodio', labelEn: 'Upcoming episode' },
  { key: 'playlists', order: 11, defaultVisible: false, labelEs: 'Playlists del canal', labelEn: 'Channel playlists' },
  { key: 'radar', order: 12, defaultVisible: false, labelEs: 'Radar de aventuras', labelEn: 'Adventure radar' },
  { key: 'gallery', order: 13, defaultVisible: false, labelEs: 'Galería de arte', labelEn: 'Art gallery' },
  { key: 'wallpapers', order: 14, defaultVisible: false, labelEs: 'Fondos de pantalla', labelEn: 'Wallpapers' },
  { key: 'roadmap', order: 15, defaultVisible: false, labelEs: 'Hoja de ruta del universo', labelEn: 'Universe roadmap' },
  { key: 'collaborations', order: 16, defaultVisible: false, labelEs: 'Colaboraciones', labelEn: 'Collaborations' },
  { key: 'seoUniverse', order: 17, defaultVisible: false, labelEs: 'Índice SEO del universo', labelEn: 'Universe SEO index' },
  { key: 'faq', order: 18, defaultVisible: true, labelEs: 'Preguntas frecuentes', labelEn: 'FAQ' },
  { key: 'closing', order: 19, defaultVisible: true, labelEs: 'Cierre y llamada a la acción', labelEn: 'Closing CTA' },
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
    .map(({ fallbackOrder: _fallbackOrder, ...rest }) => rest);
}
