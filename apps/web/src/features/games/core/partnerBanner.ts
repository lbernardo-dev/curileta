export interface PartnerBannerConfig {
  enabled: boolean;
  partnerName: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  ctaEs: string;
  ctaEn: string;
  image: string;
  destinationUrl: string;
  startDate?: string;
  endDate?: string;
  placement: 'hub-mid' | 'hub-footer';
  locales: readonly string[];
}

/**
 * Subtle, non-prominent partner collaboration placed at the bottom of the
 * Games Hub (never inside active games).
 */
export const PARTNER_BANNER_CONFIG: PartnerBannerConfig = {
  enabled: true,
  partnerName: 'JuegaLindo.com',
  titleEs: 'En colaboración con',
  titleEn: 'In collaboration with',
  descriptionEs: 'Más juegos infantiles en la web colaboradora.',
  descriptionEn: 'More kids games on our partner site.',
  ctaEs: 'Abrir JuegaLindo.com',
  ctaEn: 'Open JuegaLindo.com',
  image: '/images/partners/juegalindo-logo.png',
  destinationUrl: 'https://juegalindo.com',
  placement: 'hub-footer',
  locales: ['es', 'en'],
};

export function isSafePartnerUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function shouldShowPartnerBanner(
  config: PartnerBannerConfig,
  locale: string,
  now: Date = new Date(),
): boolean {
  if (!config.enabled) return false;
  if (!config.partnerName.trim()) return false;
  if (!isSafePartnerUrl(config.destinationUrl)) return false;
  if (config.locales.length > 0 && !config.locales.includes(locale)) return false;

  const nowMs = now.getTime();
  if (config.startDate) {
    const startMs = Date.parse(config.startDate);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (config.endDate) {
    const endMs = Date.parse(config.endDate);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }

  return true;
}
