import 'server-only';

import type { SiteSettings } from '@curileta/cms';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export interface YouTubeChannelPlaylistSummary {
  id: string;
  title: string;
  itemCount: number;
  thumbnailUrl?: string;
}

export type YouTubeChannelConfig = Pick<
  SiteSettings,
  | 'youtubeChannelUrl'
  | 'youtubeChannelTitle'
  | 'youtubeChannelDescription'
  | 'youtubeChannelTags'
  | 'youtubeChannelAvatarUrl'
  | 'youtubeChannelHeaderUrl'
> & {
  youtubeChannelId?: string;
  youtubeSubscriberCount?: string;
  youtubeVideoCount?: string;
  youtubeViewCount?: string;
  youtubePlaylists?: YouTubeChannelPlaylistSummary[];
  lastSyncedAt?: string;
  lastSyncSummary?: string;
};

export type ResolvedSiteSettings = SiteSettings & Partial<YouTubeChannelConfig>;

export async function resolveYouTubeChannelSettings(settings: SiteSettings): Promise<ResolvedSiteSettings> {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .from('youtube_channel_settings')
      .select('config')
      .eq('setting_key', 'primary')
      .maybeSingle();

    if (error || !data?.config || typeof data.config !== 'object') return settings;
    return { ...settings, ...(data.config as Partial<YouTubeChannelConfig>) };
  } catch {
    return settings;
  }
}
