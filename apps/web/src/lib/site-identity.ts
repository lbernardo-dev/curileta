/**
 * Single source of truth for public Curileta identity links.
 *
 * Keep marketing surfaces, metadata and fallbacks aligned here instead of
 * repeating social handles across components. CMS values may override the
 * YouTube URL only when they are valid HTTPS URLs and do not use the retired
 * incorrect handle.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com').replace(/\/$/, '');
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/hero/curileta-og-1200x630.jpg`;

export const OFFICIAL_LINKS = {
  youtube: 'https://www.youtube.com/@AventurasdeCurileta',
  instagram: 'https://www.instagram.com/aventurasdecurileta/',
  facebook: 'https://www.facebook.com/p/Las-Aventuras-de-Curileta-61597580498024/',
  pinterest: 'https://www.pinterest.com/lasaventurasdecurileta/',
} as const;

const RETIRED_YOUTUBE_HANDLES = new Set(['@curileta', '@lasaventurasdecurileta']);

export function resolveOfficialYouTubeUrl(configuredUrl?: string | null): string {
  if (!configuredUrl) return OFFICIAL_LINKS.youtube;

  try {
    const url = new URL(configuredUrl);
    const handle = url.pathname.split('/').filter(Boolean)[0]?.toLowerCase();
    if (url.protocol !== 'https:' || !url.hostname.endsWith('youtube.com')) {
      return OFFICIAL_LINKS.youtube;
    }
    if (handle && RETIRED_YOUTUBE_HANDLES.has(handle)) {
      return OFFICIAL_LINKS.youtube;
    }
    return url.toString();
  } catch {
    return OFFICIAL_LINKS.youtube;
  }
}
