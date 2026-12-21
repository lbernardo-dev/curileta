export type NewsletterProviderMode = 'auto' | 'resend' | 'brevo';
export type NewsletterResolvedProvider = 'resend' | 'brevo';
export type NewsletterFrequency = 'weekly' | 'biweekly' | 'eventual';
export type NewsletterCampaignKind = 'story' | 'letter' | 'postcard' | 'update';
export type NewsletterCampaignLocale = 'es' | 'en' | 'both';
export type NewsletterCampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
export type NewsletterSubscriberStatus = 'pending' | 'confirmed' | 'unsubscribed';

export const NEWSLETTER_CONSENT_VERSION = '2026-12-21-v1';

export interface NewsletterSettings {
  enabled: boolean;
  provider: NewsletterProviderMode;
  frequency: NewsletterFrequency;
  senderName: string;
  replyToEmail: string;
  footerNoteEs: string;
  footerNoteEn: string;
}

export const DEFAULT_NEWSLETTER_SETTINGS: NewsletterSettings = {
  enabled: false,
  provider: 'auto',
  frequency: 'weekly',
  senderName: 'Las Aventuras de Curileta',
  replyToEmail: '',
  footerNoteEs: 'Recibes este correo porque una persona adulta confirmó su suscripción voluntaria a Las Aventuras de Curileta.',
  footerNoteEn: 'You are receiving this email because an adult confirmed a voluntary subscription to The Adventures of Curileta.',
};

export interface NewsletterCampaign {
  id: string;
  kind: NewsletterCampaignKind;
  locale: NewsletterCampaignLocale;
  subjectEs: string;
  subjectEn: string;
  preheaderEs: string;
  preheaderEn: string;
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
  ctaLabelEs: string;
  ctaLabelEn: string;
  ctaUrl: string;
  imageUrl: string;
  status: NewsletterCampaignStatus;
  scheduledAt: string | null;
  sentAt: string | null;
  sentCount: number;
  failedCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export const CAMPAIGN_KIND_LABELS: Record<NewsletterCampaignKind, { es: string; en: string }> = {
  story: { es: 'Historia', en: 'Story' },
  letter: { es: 'Carta de Pompón', en: 'Letter from Pompón' },
  postcard: { es: 'Postal de viaje', en: 'Travel postcard' },
  update: { es: 'Novedades', en: 'Updates' },
};

export const FREQUENCY_LABELS: Record<NewsletterFrequency, { es: string; en: string }> = {
  weekly: { es: 'Semanal', en: 'Weekly' },
  biweekly: { es: 'Quincenal', en: 'Biweekly' },
  eventual: { es: 'Eventual (cuando haya historia)', en: 'Occasional (when a story is ready)' },
};

export function normalizeNewsletterEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return null;
  return normalized;
}
