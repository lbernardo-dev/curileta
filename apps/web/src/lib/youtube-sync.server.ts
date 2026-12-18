import 'server-only';

import { revalidatePath } from 'next/cache';
import type { Song, Video } from '@curileta/cms';
import { cmsProvider } from '@/lib/cms';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  resolveYouTubeChannelSettings,
  type YouTubeChannelConfig,
  type YouTubeChannelPlaylistSummary,
} from '@/lib/youtube-channel-settings.server';
import { makeYouTubeItemKey } from '@/lib/youtube-content.server';
import { getManagedYouTubeMediaPath } from '@/lib/youtube-media.server';

interface YouTubeThumbnailMap {
  default?: { url?: string };
  medium?: { url?: string };
  high?: { url?: string };
  standard?: { url?: string };
  maxres?: { url?: string };
}

interface YouTubeChannelResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      description?: string;
      customUrl?: string;
      thumbnails?: YouTubeThumbnailMap;
      localized?: { title?: string; description?: string };
    };
    brandingSettings?: {
      channel?: {
        title?: string;
        description?: string;
        keywords?: string;
      };
      image?: {
        bannerExternalUrl?: string;
      };
    };
    statistics?: {
      viewCount?: string;
      subscriberCount?: string;
      hiddenSubscriberCount?: boolean;
      videoCount?: string;
    };
    contentDetails?: {
      relatedPlaylists?: {
        uploads?: string;
      };
    };
  }>;
}

interface YouTubePlaylistsResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      thumbnails?: YouTubeThumbnailMap;
    };
    contentDetails?: {
      itemCount?: number;
    };
  }>;
}

interface YouTubePlaylistItemsResponse {
  nextPageToken?: string;
  items?: Array<{
    snippet?: {
      resourceId?: { videoId?: string };
      title?: string;
    };
    contentDetails?: {
      videoId?: string;
    };
  }>;
}

interface YouTubeVideosResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      publishedAt?: string;
      channelId?: string;
      title?: string;
      description?: string;
      thumbnails?: YouTubeThumbnailMap;
      channelTitle?: string;
      tags?: string[];
      categoryId?: string;
      liveBroadcastContent?: string;
      defaultLanguage?: string;
      defaultAudioLanguage?: string;
      localized?: { title?: string; description?: string };
    };
    contentDetails?: {
      duration?: string;
      dimension?: string;
      definition?: string;
      caption?: string;
      licensedContent?: boolean;
      projection?: string;
    };
    status?: {
      privacyStatus?: string;
      embeddable?: boolean;
      license?: string;
      madeForKids?: boolean;
      selfDeclaredMadeForKids?: boolean;
    };
    statistics?: {
      viewCount?: string;
      likeCount?: string;
      commentCount?: string;
      favoriteCount?: string;
    };
    localizations?: Record<string, { title?: string; description?: string }>;
  }>;
}

export interface YouTubeSyncResult {
  syncedAt: string;
  channelId: string;
  channelTitle: string;
  videosScanned: number;
  createdCount: number;
  updatedCount: number;
  playlistsCount: number;
  subscriberCount: string;
  videoCount: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeUuidOrNull(value?: string | null): string | null {
  return value && UUID_PATTERN.test(value) ? value : null;
}

async function fetchYouTubeApi<T>(endpoint: string, params: Record<string, string>, apiKey: string): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  url.searchParams.set('key', apiKey);

  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`YouTube Data API error (${response.status}): ${text.slice(0, 200)}`);
  }

  return response.json() as Promise<T>;
}

function extractChannelLookup(channelUrl: string): { forHandle?: string; id?: string } {
  try {
    const parsed = new URL(channelUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const handle = segments.find((s) => s.startsWith('@'));
    if (handle) return { forHandle: handle };
    const channelIdx = segments.indexOf('channel');
    if (channelIdx >= 0 && segments[channelIdx + 1]) {
      return { id: segments[channelIdx + 1] };
    }
  } catch {
    // Fallback below
  }
  return { forHandle: '@AventurasdeCurileta' };
}

function parseDurationSeconds(isoDuration: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(isoDuration || '');
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

function formatDuration(isoDuration: string): string {
  const totalSeconds = parseDurationSeconds(isoDuration);
  if (!totalSeconds) return '';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function pickBestThumbnail(thumbnails: YouTubeThumbnailMap | undefined, videoId?: string): string {
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '')
  );
}

function parseKeywords(raw: string | undefined, fallback: string[]): string[] {
  if (!raw) return fallback;
  const matches = raw.match(/"[^"]+"|\S+/g) || [];
  const cleaned = matches
    .map((item) => item.replace(/^"|"$/g, '').trim())
    .filter((item) => item.length > 0 && item.length <= 32);
  return cleaned.length > 0 ? [...new Set(cleaned)].slice(0, 8) : fallback;
}

function slugifyVideo(title: string, videoId: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base ? `${base}-${videoId.slice(0, 6).toLowerCase()}` : `video-${videoId.toLowerCase()}`;
}

function revalidateAllYouTubeRoutes() {
  for (const path of ['/es', '/en', '/es/videos', '/en/videos', '/es/canciones', '/en/canciones', '/admin/youtube']) {
    revalidatePath(path);
  }
}

export async function syncYouTubeChannelAndCatalog(updatedByUserId?: string | null): Promise<YouTubeSyncResult> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error('Falta configurar YOUTUBE_API_KEY en el servidor.');
  }

  const updatedByUuid = safeUuidOrNull(updatedByUserId);
  const baseSettings = await cmsProvider.getSiteSettings('es');
  const currentConfig = await resolveYouTubeChannelSettings(baseSettings);
  const channelUrl = currentConfig.youtubeChannelUrl?.startsWith('https://')
    ? currentConfig.youtubeChannelUrl
    : 'https://www.youtube.com/@AventurasdeCurileta';

  const lookup = extractChannelLookup(channelUrl);
  const channelRes = await fetchYouTubeApi<YouTubeChannelResponse>(
    'channels',
    {
      part: 'snippet,brandingSettings,statistics,contentDetails',
      ...(lookup.forHandle ? { forHandle: lookup.forHandle } : { id: lookup.id || '' }),
    },
    apiKey,
  );

  const channel = channelRes.items?.[0];
  if (!channel?.id || !channel.snippet) {
    throw new Error('No se encontró el canal en YouTube Data API v3.');
  }

  const channelId = channel.id;
  const channelTitle = (channel.brandingSettings?.channel?.title || channel.snippet.title || '').trim();
  const channelDescription = (channel.brandingSettings?.channel?.description || channel.snippet.description || '').trim();
  const avatarUrl = pickBestThumbnail(channel.snippet.thumbnails);
  const rawBanner = channel.brandingSettings?.image?.bannerExternalUrl;
  const bannerUrl = rawBanner ? `${rawBanner}=w2120-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj` : '';

  // Fetch playlists and map videoId -> { playlistId, playlistTitle }
  const playlistsRes = await fetchYouTubeApi<YouTubePlaylistsResponse>(
    'playlists',
    { part: 'snippet,contentDetails', channelId, maxResults: '50' },
    apiKey,
  );

  const playlists: YouTubeChannelPlaylistSummary[] = [];
  const videoPlaylistMap = new Map<string, { playlistId: string; playlistTitle: string }>();

  for (const pl of playlistsRes.items || []) {
    if (!pl.id || !pl.snippet?.title) continue;
    playlists.push({
      id: pl.id,
      title: pl.snippet.title,
      itemCount: pl.contentDetails?.itemCount ?? 0,
      thumbnailUrl: pickBestThumbnail(pl.snippet.thumbnails),
    });

    try {
      const plItems = await fetchYouTubeApi<YouTubePlaylistItemsResponse>(
        'playlistItems',
        { part: 'contentDetails', playlistId: pl.id, maxResults: '50' },
        apiKey,
      );
      for (const item of plItems.items || []) {
        const vid = item.contentDetails?.videoId;
        if (vid && !videoPlaylistMap.has(vid)) {
          videoPlaylistMap.set(vid, { playlistId: pl.id, playlistTitle: pl.snippet.title });
        }
      }
    } catch {
      // Non-fatal if a single playlist items call fails
    }
  }

  // Fetch uploads playlist items (up to 200 videos)
  const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
  const uploadedVideoIds: string[] = [];
  if (uploadsPlaylistId) {
    let pageToken = '';
    for (let page = 0; page < 4; page += 1) {
      const pageRes = await fetchYouTubeApi<YouTubePlaylistItemsResponse>(
        'playlistItems',
        {
          part: 'contentDetails',
          playlistId: uploadsPlaylistId,
          maxResults: '50',
          ...(pageToken ? { pageToken } : {}),
        },
        apiKey,
      );
      for (const item of pageRes.items || []) {
        const vid = item.contentDetails?.videoId;
        if (vid && !uploadedVideoIds.includes(vid)) {
          uploadedVideoIds.push(vid);
        }
      }
      if (!pageRes.nextPageToken) break;
      pageToken = pageRes.nextPageToken;
    }
  }

  // Fetch full video details in batches of 50
  const apiVideos: NonNullable<YouTubeVideosResponse['items']> = [];
  for (let i = 0; i < uploadedVideoIds.length; i += 50) {
    const chunk = uploadedVideoIds.slice(i, i + 50);
    const videosRes = await fetchYouTubeApi<YouTubeVideosResponse>(
      'videos',
      {
        part: 'snippet,contentDetails,statistics,status,localizations',
        id: chunk.join(','),
      },
      apiKey,
    );
    if (videosRes.items) apiVideos.push(...videosRes.items);
  }

  const supabase = createSupabaseAdminClient();
  const [{ data: existingRows, error: rowsError }, sourceVideos, sourceSongs] = await Promise.all([
    supabase.from('youtube_content_overrides').select('item_key, content_type, payload, is_deleted'),
    cmsProvider.getVideos('es'),
    cmsProvider.getSongs('es'),
  ]);
  if (rowsError) {
    throw new Error(`No se pudieron leer los vídeos existentes: ${rowsError.message}`);
  }

  type OverrideRow = {
    item_key: string;
    content_type: 'video' | 'song';
    payload: Record<string, unknown>;
    is_deleted: boolean;
  };

  // Index ALL existing items across overrides (both video and song) and CMS sources by YouTube ID to prevent ANY duplicate.
  const rows = (existingRows || []) as OverrideRow[];
  const overrideByYouTubeId = new Map<string, OverrideRow>();
  for (const row of rows) {
    const ytId = typeof row.payload?.youtubeId === 'string' ? row.payload.youtubeId.trim() : '';
    if (ytId && !overrideByYouTubeId.has(ytId)) {
      overrideByYouTubeId.set(ytId, row);
    }
  }

  const sourceVideoByYouTubeId = new Map<string, Video>();
  for (const v of sourceVideos) {
    if (v.youtubeId && !sourceVideoByYouTubeId.has(v.youtubeId.trim())) {
      sourceVideoByYouTubeId.set(v.youtubeId.trim(), v);
    }
  }

  const sourceSongByYouTubeId = new Map<string, Song>();
  for (const s of sourceSongs) {
    if (s.youtubeId && !sourceSongByYouTubeId.has(s.youtubeId.trim())) {
      sourceSongByYouTubeId.set(s.youtubeId.trim(), s);
    }
  }

  const nowIso = new Date().toISOString();
  let createdCount = 0;
  let updatedCount = 0;

  for (const apiVideo of apiVideos) {
    const videoId = apiVideo.id;
    const snippet = apiVideo.snippet;
    if (!videoId || !snippet) continue;
    if (apiVideo.status?.privacyStatus && apiVideo.status.privacyStatus !== 'public') continue;

    const existingOverride = overrideByYouTubeId.get(videoId);
    if (existingOverride?.is_deleted) continue;

    const sourceVideo = sourceVideoByYouTubeId.get(videoId);
    const sourceSong = sourceSongByYouTubeId.get(videoId);
    const durationSeconds = parseDurationSeconds(apiVideo.contentDetails?.duration || '');
    const duration = formatDuration(apiVideo.contentDetails?.duration || '');
    const tags = (snippet.tags || []).slice(0, 50);
    const isShort =
      (durationSeconds > 0 && durationSeconds <= 62) ||
      tags.some((t) => t.toLowerCase() === 'shorts') ||
      (snippet.title || '').toLowerCase().includes('#short');
    const playlistMatch = videoPlaylistMap.get(videoId);
    const bestThumb = pickBestThumbnail(snippet.thumbnails, videoId);
    const esTitle = apiVideo.localizations?.es?.title || snippet.title || '';
    const enTitle = apiVideo.localizations?.en?.title || snippet.localized?.title || esTitle;
    const esDesc = apiVideo.localizations?.es?.description || snippet.description || '';
    const enDesc = apiVideo.localizations?.en?.description || snippet.localized?.description || esDesc;

    const youtubeMetadata = {
      channelId: snippet.channelId || channelId,
      channelTitle: snippet.channelTitle || channelTitle,
      categoryId: snippet.categoryId || '',
      viewCount: apiVideo.statistics?.viewCount || '',
      likeCount: apiVideo.statistics?.likeCount || '',
      commentCount: apiVideo.statistics?.commentCount || '',
      favoriteCount: apiVideo.statistics?.favoriteCount || '',
      defaultLanguage: snippet.defaultLanguage || '',
      defaultAudioLanguage: snippet.defaultAudioLanguage || '',
      liveBroadcastContent: snippet.liveBroadcastContent || '',
      privacyStatus: apiVideo.status?.privacyStatus || 'public',
      dimension: apiVideo.contentDetails?.dimension || '',
      definition: apiVideo.contentDetails?.definition || '',
      caption: apiVideo.contentDetails?.caption || '',
      licensedContent: apiVideo.contentDetails?.licensedContent,
      projection: apiVideo.contentDetails?.projection || '',
      embeddable: apiVideo.status?.embeddable,
      license: apiVideo.status?.license || '',
      madeForKids: apiVideo.status?.madeForKids,
      selfDeclaredMadeForKids: apiVideo.status?.selfDeclaredMadeForKids,
      playlistId: playlistMatch?.playlistId || undefined,
      playlistName: playlistMatch?.playlistTitle || undefined,
      thumbnailUrls: Object.fromEntries(
        Object.entries(snippet.thumbnails || {}).flatMap(([size, img]) => (img?.url ? [[size, img.url]] : [])),
      ),
    };

    const existingItem = existingOverride?.payload || (sourceVideo as unknown as Record<string, unknown> | undefined) || (sourceSong as unknown as Record<string, unknown> | undefined);

    if (existingItem) {
      // Never duplicate: update metadata, playlist categorization, duration & tags on the existing item key.
      const targetKind: 'video' | 'song' = existingOverride?.content_type || (sourceVideo ? 'video' : 'song');
      const existingId = typeof existingItem.id === 'string' && existingItem.id ? existingItem.id : videoId;
      const itemKey = existingOverride?.item_key || makeYouTubeItemKey(targetKind, existingId);
      const hasCustomThumbnail = Boolean(getManagedYouTubeMediaPath(existingItem.thumbnail));
      const hasCustomCover = Boolean(getManagedYouTubeMediaPath(existingItem.coverImage));

      const nextPayload = {
        ...existingItem,
        id: existingId,
        slug: existingItem.slug || slugifyVideo(esTitle, videoId),
        youtubeId: videoId,
        ...(targetKind === 'video'
          ? { thumbnail: hasCustomThumbnail ? existingItem.thumbnail : bestThumb }
          : { coverImage: hasCustomCover ? existingItem.coverImage : (existingItem.coverImage || bestThumb) }),
        duration: duration || existingItem.duration || '',
        publishedAt: snippet.publishedAt || existingItem.publishedAt || nowIso,
        tags: tags.length > 0 ? tags : existingItem.tags || [],
        playlist: playlistMatch?.playlistTitle || existingItem.playlist || undefined,
        youtubeMetadata,
      };

      const { error } = await supabase.from('youtube_content_overrides').upsert(
        {
          item_key: itemKey,
          content_type: targetKind,
          payload: nextPayload,
          is_deleted: false,
          updated_by: updatedByUuid,
          updated_at: nowIso,
        },
        { onConflict: 'item_key' },
      );
      if (error) throw new Error(`Error actualizando vídeo ${videoId}: ${error.message}`);
      updatedCount += 1;
    } else {
      // Brand new video not present in overrides or CMS sources
      const itemKey = makeYouTubeItemKey('video', videoId);
      const nextPayload = {
        id: videoId,
        slug: slugifyVideo(esTitle, videoId),
        title: { es: esTitle, en: enTitle },
        description: { es: esDesc, en: enDesc },
        youtubeId: videoId,
        thumbnail: bestThumb,
        duration,
        type: isShort ? 'short' : 'episode',
        publishedAt: snippet.publishedAt || nowIso,
        tags,
        ...(playlistMatch?.playlistTitle ? { playlist: playlistMatch.playlistTitle } : {}),
        isPublished: true,
        youtubeMetadata,
      };

      const { error } = await supabase.from('youtube_content_overrides').upsert(
        {
          item_key: itemKey,
          content_type: 'video',
          payload: nextPayload,
          is_deleted: false,
          updated_by: updatedByUuid,
          updated_at: nowIso,
        },
        { onConflict: 'item_key' },
      );
      if (error) throw new Error(`Error creando vídeo ${videoId}: ${error.message}`);
      createdCount += 1;
    }
  }

  const preserveCustomAvatar = Boolean(getManagedYouTubeMediaPath(currentConfig.youtubeChannelAvatarUrl));
  const preserveCustomHeader = Boolean(getManagedYouTubeMediaPath(currentConfig.youtubeChannelHeaderUrl));
  const subscriberCount = channel.statistics?.hiddenSubscriberCount ? '' : (channel.statistics?.subscriberCount || '');
  const videoCount = channel.statistics?.videoCount || String(apiVideos.length);
  const viewCount = channel.statistics?.viewCount || '';
  const summaryText = `${apiVideos.length} vídeos revisados (${createdCount} nuevos, ${updatedCount} actualizados), ${playlists.length} listas.`;

  const nextChannelConfig: YouTubeChannelConfig = {
    youtubeChannelUrl: channelUrl,
    youtubeChannelTitle: {
      es: channelTitle || currentConfig.youtubeChannelTitle?.es || 'Las Aventuras de Curileta',
      en: channel.snippet.localized?.title || channelTitle || currentConfig.youtubeChannelTitle?.en || 'Curileta’s Adventures',
    },
    youtubeChannelDescription: {
      es: channelDescription || currentConfig.youtubeChannelDescription?.es || '',
      en: channel.snippet.localized?.description || channelDescription || currentConfig.youtubeChannelDescription?.en || '',
    },
    youtubeChannelTags: parseKeywords(
      channel.brandingSettings?.channel?.keywords,
      currentConfig.youtubeChannelTags || ['Aventuras', 'Familia', 'Música'],
    ),
    youtubeChannelAvatarUrl: preserveCustomAvatar
      ? currentConfig.youtubeChannelAvatarUrl || ''
      : avatarUrl || currentConfig.youtubeChannelAvatarUrl || '',
    youtubeChannelHeaderUrl: preserveCustomHeader
      ? currentConfig.youtubeChannelHeaderUrl || ''
      : bannerUrl || currentConfig.youtubeChannelHeaderUrl || '',
    youtubeChannelId: channelId,
    youtubeSubscriberCount: subscriberCount,
    youtubeVideoCount: videoCount,
    youtubeViewCount: viewCount,
    youtubePlaylists: playlists,
    lastSyncedAt: nowIso,
    lastSyncSummary: summaryText,
  };

  const { error: settingsError } = await supabase.from('youtube_channel_settings').upsert(
    {
      setting_key: 'primary',
      config: nextChannelConfig,
      updated_by: updatedByUuid,
      updated_at: nowIso,
    },
    { onConflict: 'setting_key' },
  );

  if (settingsError) {
    throw new Error(`Error guardando configuración del canal: ${settingsError.message}`);
  }

  revalidateAllYouTubeRoutes();

  return {
    syncedAt: nowIso,
    channelId,
    channelTitle,
    videosScanned: apiVideos.length,
    createdCount,
    updatedCount,
    playlistsCount: playlists.length,
    subscriberCount,
    videoCount,
  };
}
