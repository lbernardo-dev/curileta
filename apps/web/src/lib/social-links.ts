import { OFFICIAL_LINKS } from './site-identity';

export type SocialIconKey =
  | 'youtube'
  | 'instagram'
  | 'facebook'
  | 'pinterest'
  | 'tiktok'
  | 'x'
  | 'threads'
  | 'linkedin'
  | 'whatsapp'
  | 'telegram'
  | 'spotify'
  | 'podcast'
  | 'twitch'
  | 'discord'
  | 'bluesky'
  | 'globe';

export interface SocialProfileItem {
  id: string;
  label: string;
  url: string;
  iconKey: SocialIconKey;
  enabled: boolean;
  showInLanding: boolean;
  showInFooter: boolean;
}

export interface SocialLinkEntry {
  url: string;
  enabled: boolean;
}

export interface SiteSocialSettings {
  profiles: SocialProfileItem[];
  links: {
    youtube: SocialLinkEntry;
    instagram: SocialLinkEntry;
    facebook: SocialLinkEntry;
    pinterest: SocialLinkEntry;
    tiktok: SocialLinkEntry;
    x: SocialLinkEntry;
    whatsappChannel: SocialLinkEntry;
  };
  defaultHashtags: string[];
  shareIntroEs: string;
  shareIntroEn: string;
}

export const SOCIAL_ICON_OPTIONS: Array<{
  key: SocialIconKey;
  label: string;
  hoverClass: string;
  placeholder: string;
}> = [
  { key: 'youtube', label: 'YouTube', hoverClass: 'hover:bg-red-600 hover:text-white hover:border-red-500', placeholder: 'https://www.youtube.com/@AventurasdeCurileta' },
  { key: 'instagram', label: 'Instagram', hoverClass: 'hover:bg-pink-600 hover:text-white hover:border-pink-500', placeholder: 'https://www.instagram.com/aventurasdecurileta/' },
  { key: 'facebook', label: 'Facebook', hoverClass: 'hover:bg-blue-600 hover:text-white hover:border-blue-500', placeholder: 'https://www.facebook.com/...' },
  { key: 'pinterest', label: 'Pinterest', hoverClass: 'hover:bg-rose-600 hover:text-white hover:border-rose-500', placeholder: 'https://www.pinterest.com/...' },
  { key: 'tiktok', label: 'TikTok', hoverClass: 'hover:bg-slate-900 hover:text-white hover:border-slate-700', placeholder: 'https://www.tiktok.com/@...' },
  { key: 'x', label: 'X (Twitter)', hoverClass: 'hover:bg-slate-900 hover:text-white hover:border-slate-700', placeholder: 'https://x.com/...' },
  { key: 'threads', label: 'Threads', hoverClass: 'hover:bg-slate-900 hover:text-white hover:border-slate-700', placeholder: 'https://www.threads.net/@...' },
  { key: 'linkedin', label: 'LinkedIn', hoverClass: 'hover:bg-sky-700 hover:text-white hover:border-sky-600', placeholder: 'https://www.linkedin.com/company/...' },
  { key: 'whatsapp', label: 'WhatsApp', hoverClass: 'hover:bg-emerald-600 hover:text-white hover:border-emerald-500', placeholder: 'https://whatsapp.com/channel/...' },
  { key: 'telegram', label: 'Telegram', hoverClass: 'hover:bg-sky-500 hover:text-white hover:border-sky-400', placeholder: 'https://t.me/...' },
  { key: 'spotify', label: 'Spotify', hoverClass: 'hover:bg-green-600 hover:text-white hover:border-green-500', placeholder: 'https://open.spotify.com/...' },
  { key: 'podcast', label: 'Podcast', hoverClass: 'hover:bg-purple-600 hover:text-white hover:border-purple-500', placeholder: 'https://podcasts.apple.com/...' },
  { key: 'twitch', label: 'Twitch', hoverClass: 'hover:bg-violet-600 hover:text-white hover:border-violet-500', placeholder: 'https://www.twitch.tv/...' },
  { key: 'discord', label: 'Discord', hoverClass: 'hover:bg-indigo-600 hover:text-white hover:border-indigo-500', placeholder: 'https://discord.gg/...' },
  { key: 'bluesky', label: 'Bluesky', hoverClass: 'hover:bg-sky-500 hover:text-white hover:border-sky-400', placeholder: 'https://bsky.app/profile/...' },
  { key: 'globe', label: 'Web / Otro', hoverClass: 'hover:bg-emerald-700 hover:text-white hover:border-emerald-600', placeholder: 'https://...' },
];

export const DEFAULT_SOCIAL_PROFILES: SocialProfileItem[] = [
  { id: 'youtube', label: 'YouTube', url: OFFICIAL_LINKS.youtube, iconKey: 'youtube', enabled: true, showInLanding: true, showInFooter: true },
  { id: 'instagram', label: 'Instagram', url: OFFICIAL_LINKS.instagram, iconKey: 'instagram', enabled: true, showInLanding: true, showInFooter: true },
  { id: 'facebook', label: 'Facebook', url: OFFICIAL_LINKS.facebook, iconKey: 'facebook', enabled: true, showInLanding: true, showInFooter: true },
  { id: 'pinterest', label: 'Pinterest', url: OFFICIAL_LINKS.pinterest, iconKey: 'pinterest', enabled: true, showInLanding: true, showInFooter: true },
];

export const DEFAULT_SOCIAL_SETTINGS: SiteSocialSettings = {
  profiles: DEFAULT_SOCIAL_PROFILES,
  links: {
    youtube: { url: OFFICIAL_LINKS.youtube, enabled: true },
    instagram: { url: OFFICIAL_LINKS.instagram, enabled: true },
    facebook: { url: OFFICIAL_LINKS.facebook, enabled: true },
    pinterest: { url: OFFICIAL_LINKS.pinterest, enabled: true },
    tiktok: { url: '', enabled: false },
    x: { url: '', enabled: false },
    whatsappChannel: { url: '', enabled: false },
  },
  defaultHashtags: ['#Curileta', '#LasAventurasDeCurileta', '#CuentosInfantiles'],
  shareIntroEs: 'Descubre el universo de Las Aventuras de Curileta: libro ilustrado, juegos gratis sin registro e imprimibles para familias.',
  shareIntroEn: 'Discover The Adventures of Curileta: illustrated book, free kids games without registration and family printables.',
};

export function isSocialIconKey(value: unknown): value is SocialIconKey {
  return SOCIAL_ICON_OPTIONS.some((option) => option.key === value);
}

export function getSocialIconMeta(iconKey: SocialIconKey) {
  return SOCIAL_ICON_OPTIONS.find((option) => option.key === iconKey) || SOCIAL_ICON_OPTIONS[SOCIAL_ICON_OPTIONS.length - 1];
}

export function buildLegacyLinksFromProfiles(profiles: SocialProfileItem[]): SiteSocialSettings['links'] {
  const findByIcon = (icon: SocialIconKey, fallbackUrl = '') => {
    const match = profiles.find((item) => item.iconKey === icon && item.url);
    return match ? { url: match.url, enabled: match.enabled } : { url: fallbackUrl, enabled: false };
  };
  return {
    youtube: findByIcon('youtube', OFFICIAL_LINKS.youtube),
    instagram: findByIcon('instagram', OFFICIAL_LINKS.instagram),
    facebook: findByIcon('facebook', OFFICIAL_LINKS.facebook),
    pinterest: findByIcon('pinterest', OFFICIAL_LINKS.pinterest),
    tiktok: findByIcon('tiktok', ''),
    x: findByIcon('x', ''),
    whatsappChannel: findByIcon('whatsapp', ''),
  };
}

export function getActiveSocialProfiles(
  profiles: SocialProfileItem[] | undefined,
  placement: 'landing' | 'footer',
): SocialProfileItem[] {
  const source = profiles && profiles.length > 0 ? profiles : DEFAULT_SOCIAL_PROFILES;
  return source.filter((item) =>
    item.enabled
    && Boolean(item.url)
    && (placement === 'landing' ? item.showInLanding : item.showInFooter),
  );
}
