import type { SeasonalEvent } from '@curileta/cms';

export interface HeroVideoAsset {
  url: string;
  webmUrl?: string;
  poster: string;
}

export const HERO_BASE_VIDEOS = [
  {
    url: '/videos/hero/base/curileta-base-sin-mapa.mp4',
    webmUrl: '/videos/hero/base/curileta-base-sin-mapa.webm',
    poster: '/images/hero/video-posters/curileta-base-sin-mapa.jpg',
  },
  {
    url: '/videos/hero/base/curileta-base-mapa-mundo.mp4',
    webmUrl: '/videos/hero/base/curileta-base-mapa-mundo.webm',
    poster: '/images/hero/video-posters/curileta-base-mapa-mundo.jpg',
  },
] as const satisfies readonly HeroVideoAsset[];

export const HERO_EVENT_VIDEOS: Partial<Record<SeasonalEvent['themeKey'], HeroVideoAsset>> = {
  halloween: {
    url: '/videos/hero/events/halloween/curileta-halloween.mp4',
    webmUrl: '/videos/hero/events/halloween/curileta-halloween.webm',
    poster: '/images/hero/video-posters/curileta-halloween.jpg',
  },
  christmas: {
    url: '/videos/hero/events/christmas/curileta-christmas.mp4',
    webmUrl: '/videos/hero/events/christmas/curileta-christmas.webm',
    poster: '/images/hero/video-posters/curileta-christmas.jpg',
  },
};

export const HERO_BASE_VIDEO_INDEX_STORAGE_KEY = 'curileta-hero-base-video-index';
export const HERO_VIDEO_ROTATION_INTERVAL_MS = 5 * 60_000;
