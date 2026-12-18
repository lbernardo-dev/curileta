import 'server-only';

import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const DOWNLOADABLE_KINDS = [
  'coloring_sheet',
  'santa_letter',
  'reyes_letter',
  'envelope',
  'mask',
  'wallpaper_mobile',
  'wallpaper_desktop',
  'wallpaper_tablet',
  'printable',
] as const;

export const DOWNLOADABLE_SEASONS = [
  'all',
  'halloween',
  'christmas',
  'new_year',
  'reyes',
  'spring',
  'summer',
] as const;

export type DownloadableKind = (typeof DOWNLOADABLE_KINDS)[number];
export type DownloadableSeason = (typeof DOWNLOADABLE_SEASONS)[number];

export interface DownloadableResourceRecord {
  id: string;
  slug: string;
  resource_kind: DownloadableKind;
  season_key: DownloadableSeason;
  event_id: string | null;
  character_slug: string | null;
  age_range: 'all' | '3-5' | '6-8' | '9-12';
  locale_scope: 'both' | 'es' | 'en';
  title: { es: string; en: string };
  description: { es: string; en: string };
  file_url: string;
  file_path: string;
  thumbnail_webp_url: string;
  thumbnail_webp_path: string;
  dimensions: string;
  sort_order: number;
  is_featured: boolean;
  download_count: number;
  status: 'draft' | 'published' | 'archived';
  starts_at: string | null;
  ends_at: string | null;
  deleted_at: string | null;
  updated_at: string;
}

export async function listPublicDownloadables(filters?: {
  kind?: string;
  season?: string;
  locale?: string;
  ageRange?: string;
}): Promise<DownloadableResourceRecord[]> {
  try {
    const nowIso = new Date().toISOString();
    let query = createSupabaseAdminClient()
      .from('downloadable_resources')
      .select('*')
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('is_featured', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (filters?.kind && DOWNLOADABLE_KINDS.includes(filters.kind as DownloadableKind)) {
      query = query.eq('resource_kind', filters.kind);
    }
    if (filters?.season && DOWNLOADABLE_SEASONS.includes(filters.season as DownloadableSeason)) {
      query = query.eq('season_key', filters.season);
    }
    if (filters?.ageRange && ['all', '3-5', '6-8', '9-12'].includes(filters.ageRange)) {
      query = query.eq('age_range', filters.ageRange);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return (data as DownloadableResourceRecord[]).filter((item) => {
      if (item.starts_at && item.starts_at > nowIso) return false;
      if (item.ends_at && item.ends_at < nowIso) return false;
      if (filters?.locale === 'es' || filters?.locale === 'en') {
        if (item.locale_scope !== 'both' && item.locale_scope !== filters.locale) return false;
      }
      return true;
    });
  } catch {
    return [];
  }
}

export async function listAdminDownloadables(includeDeleted = false): Promise<DownloadableResourceRecord[]> {
  let query = createSupabaseAdminClient()
    .from('downloadable_resources')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (!includeDeleted) query = query.is('deleted_at', null);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as DownloadableResourceRecord[];
}

export async function incrementDownloadableCounter(slug: string): Promise<number> {
  const { data, error } = await createSupabaseAdminClient().rpc('increment_downloadable_count', {
    p_slug: slug,
  });
  if (error) return 0;
  return typeof data === 'number' ? data : 0;
}
