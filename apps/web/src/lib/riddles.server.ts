import 'server-only';

import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { PublicRiddleItem } from '@/features/home/HomeRiddlesSection';

export async function listPublicSeasonalRiddles(): Promise<PublicRiddleItem[]> {
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await createSupabaseAdminClient()
      .from('seasonal_riddles')
      .select('id, slug, difficulty, title, prompt, hint, answer, starts_at, ends_at')
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(12);

    if (error || !data) return [];

    return (data as Array<PublicRiddleItem & { starts_at: string | null; ends_at: string | null }>)
      .filter((item) => {
        if (item.starts_at && item.starts_at > nowIso) return false;
        if (item.ends_at && item.ends_at < nowIso) return false;
        return true;
      })
      .map(({ starts_at: _s, ends_at: _e, ...rest }) => {
        void _s;
        void _e;
        return rest;
      });
  } catch {
    return [];
  }
}
