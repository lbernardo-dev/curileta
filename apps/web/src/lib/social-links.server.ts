import 'server-only';

import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { OFFICIAL_LINKS, resolveOfficialYouTubeUrl } from './site-identity';
import {
  buildLegacyLinksFromProfiles,
  DEFAULT_SOCIAL_PROFILES,
  DEFAULT_SOCIAL_SETTINGS,
  isSocialIconKey,
  type SiteSocialSettings,
  type SocialIconKey,
  type SocialProfileItem,
} from './social-links';

function safeHttps(url: unknown, fallback = ''): string {
  if (typeof url !== 'string' || !url.trim()) return fallback;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}

function parseProfilesFromLegacyLinks(rawLinks: Record<string, unknown>): SocialProfileItem[] {
  const map: Array<{ key: string; label: string; iconKey: SocialIconKey; fallback: string; defaultEnabled: boolean }> = [
    { key: 'youtube', label: 'YouTube', iconKey: 'youtube', fallback: OFFICIAL_LINKS.youtube, defaultEnabled: true },
    { key: 'instagram', label: 'Instagram', iconKey: 'instagram', fallback: OFFICIAL_LINKS.instagram, defaultEnabled: true },
    { key: 'facebook', label: 'Facebook', iconKey: 'facebook', fallback: OFFICIAL_LINKS.facebook, defaultEnabled: true },
    { key: 'pinterest', label: 'Pinterest', iconKey: 'pinterest', fallback: OFFICIAL_LINKS.pinterest, defaultEnabled: true },
    { key: 'tiktok', label: 'TikTok', iconKey: 'tiktok', fallback: '', defaultEnabled: false },
    { key: 'x', label: 'X (Twitter)', iconKey: 'x', fallback: '', defaultEnabled: false },
    { key: 'whatsappChannel', label: 'WhatsApp', iconKey: 'whatsapp', fallback: '', defaultEnabled: false },
  ];
  const result: SocialProfileItem[] = [];
  for (const item of map) {
    const raw = rawLinks[item.key];
    const record = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
    const url = item.iconKey === 'youtube'
      ? resolveOfficialYouTubeUrl(typeof record?.url === 'string' ? record.url : item.fallback)
      : safeHttps(record?.url, item.fallback);
    if (!url) continue;
    const enabled = typeof record?.enabled === 'boolean' ? record.enabled : item.defaultEnabled;
    result.push({
      id: item.key,
      label: item.label,
      url,
      iconKey: item.iconKey,
      enabled,
      showInLanding: enabled,
      showInFooter: enabled,
    });
  }
  return result.length ? result : DEFAULT_SOCIAL_PROFILES;
}

interface SocialLinksRow {
  profiles?: unknown;
  links?: unknown;
  default_hashtags?: unknown;
  share_intro_es?: unknown;
  share_intro_en?: unknown;
}

export async function getSiteSocialSettings(): Promise<{ settings: SiteSocialSettings; storageAvailable: boolean }> {
  try {
    const supabase = createSupabaseAdminClient();
    let data: SocialLinksRow | null = null;

    const fullResult = await supabase
      .from('site_social_links')
      .select('profiles, links, default_hashtags, share_intro_es, share_intro_en')
      .eq('setting_key', 'official')
      .maybeSingle();

    if (!fullResult.error) {
      data = fullResult.data as SocialLinksRow | null;
    } else {
      const legacyResult = await supabase
        .from('site_social_links')
        .select('links, default_hashtags, share_intro_es, share_intro_en')
        .eq('setting_key', 'official')
        .maybeSingle();
      if (legacyResult.error) {
        return { settings: DEFAULT_SOCIAL_SETTINGS, storageAvailable: false };
      }
      data = legacyResult.data as SocialLinksRow | null;
    }

    if (!data) {
      return { settings: DEFAULT_SOCIAL_SETTINGS, storageAvailable: true };
    }

    const rawLinks = data.links && typeof data.links === 'object' && !Array.isArray(data.links)
      ? (data.links as Record<string, unknown>)
      : {};

    let profiles: SocialProfileItem[] = [];
    if (Array.isArray(data.profiles) && data.profiles.length > 0) {
      profiles = data.profiles.flatMap((entry, idx) => {
        if (!entry || typeof entry !== 'object') return [];
        const record = entry as Record<string, unknown>;
        const iconKey: SocialIconKey = isSocialIconKey(record.iconKey) ? record.iconKey : 'globe';
        const url = iconKey === 'youtube'
          ? resolveOfficialYouTubeUrl(typeof record.url === 'string' ? record.url : OFFICIAL_LINKS.youtube)
          : safeHttps(record.url, '');
        const label = typeof record.label === 'string' && record.label.trim() ? record.label.trim().slice(0, 60) : '';
        if (!url || !label) return [];
        return [{
          id: typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 64) : `social-${idx + 1}`,
          label,
          url,
          iconKey,
          enabled: record.enabled !== false,
          showInLanding: record.showInLanding !== false,
          showInFooter: record.showInFooter !== false,
        }];
      });
    }

    if (profiles.length === 0) {
      profiles = parseProfilesFromLegacyLinks(rawLinks);
    }

    const hashtags = Array.isArray(data.default_hashtags)
      ? data.default_hashtags
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 12)
      : DEFAULT_SOCIAL_SETTINGS.defaultHashtags;

    return {
      storageAvailable: true,
      settings: {
        profiles,
        links: buildLegacyLinksFromProfiles(profiles),
        defaultHashtags: hashtags.length ? hashtags : DEFAULT_SOCIAL_SETTINGS.defaultHashtags,
        shareIntroEs: typeof data.share_intro_es === 'string' && data.share_intro_es.trim()
          ? data.share_intro_es.trim()
          : DEFAULT_SOCIAL_SETTINGS.shareIntroEs,
        shareIntroEn: typeof data.share_intro_en === 'string' && data.share_intro_en.trim()
          ? data.share_intro_en.trim()
          : DEFAULT_SOCIAL_SETTINGS.shareIntroEn,
      },
    };
  } catch {
    return { settings: DEFAULT_SOCIAL_SETTINGS, storageAvailable: false };
  }
}
