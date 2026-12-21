import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { resolveOfficialYouTubeUrl } from '@/lib/site-identity';
import { getSiteSocialSettings } from '@/lib/social-links.server';
import {
  buildLegacyLinksFromProfiles,
  isSocialIconKey,
  type SocialProfileItem,
} from '@/lib/social-links';
import { cmsProvider } from '@/lib/cms';
import { GAME_CATALOG } from '@/features/games/gameCatalog';

function normalizeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET() {
  await requireAdmin(['owner', 'admin', 'editor']);
  const [{ settings, storageAvailable }, books, characters, videos] = await Promise.all([
    getSiteSocialSettings(),
    cmsProvider.getBooks('es'),
    cmsProvider.getCharacters('es'),
    cmsProvider.getVideos('es'),
  ]);

  let shareStats: Array<{ channel: string; count: number }> = [];
  let topSharedPaths: Array<{ path: string; count: number }> = [];
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from('analytics_daily')
      .select('event_name, path, event_count')
      .like('event_name', 'content_share_%')
      .limit(1000);
    const channelMap = new Map<string, number>();
    const pathMap = new Map<string, number>();
    for (const row of data || []) {
      const channel = String(row.event_name).replace('content_share_', '');
      const count = Number(row.event_count || 0);
      channelMap.set(channel, (channelMap.get(channel) || 0) + count);
      if (row.path) pathMap.set(row.path, (pathMap.get(row.path) || 0) + count);
    }
    shareStats = [...channelMap.entries()]
      .map(([channel, count]) => ({ channel, count }))
      .sort((a, b) => b.count - a.count);
    topSharedPaths = [...pathMap.entries()]
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  } catch {
    shareStats = [];
    topSharedPaths = [];
  }

  return NextResponse.json({
    settings,
    storageAvailable,
    shareStats,
    topSharedPaths,
    shareTargets: [
      ...books.map((book) => ({
        id: `book:${book.slug}`,
        type: 'Libro',
        titleEs: book.title.es,
        titleEn: book.title.en || book.title.es,
        descEs: book.description.es,
        descEn: book.description.en || book.description.es,
        pathEs: `/es/libros/${book.slug}`,
        pathEn: `/en/libros/${book.slug}`,
      })),
      ...GAME_CATALOG.map((game) => ({
        id: `game:${game.key}`,
        type: 'Juego',
        titleEs: game.titleEs,
        titleEn: game.titleEn,
        descEs: `${game.descriptionEs} Juego gratis sin registro para ${game.ageEs}.`,
        descEn: `${game.descriptionEn} Free kids game without registration for ${game.ageEn}.`,
        pathEs: `/es/juegos/${game.key}`,
        pathEn: `/en/juegos/${game.key}`,
      })),
      ...characters.slice(0, 12).map((char) => ({
        id: `character:${char.slug}`,
        type: 'Personaje',
        titleEs: char.name,
        titleEn: char.name,
        descEs: char.shortDescription.es,
        descEn: char.shortDescription.en || char.shortDescription.es,
        pathEs: `/es/personajes/${char.slug}`,
        pathEn: `/en/personajes/${char.slug}`,
      })),
      ...videos.slice(0, 8).map((video) => ({
        id: `video:${video.slug}`,
        type: 'Vídeo',
        titleEs: video.title.es,
        titleEn: video.title.en || video.title.es,
        descEs: video.description?.es || video.title.es,
        descEn: video.description?.en || video.description?.es || video.title.es,
        pathEs: `/es/videos`,
        pathEn: `/en/videos`,
      })),
    ],
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PUT(request: Request) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return NextResponse.json({ error: 'Solicitud demasiado grande.' }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Formato JSON inválido.' }, { status: 400 });
  }

  const rawProfiles = Array.isArray(body.profiles) ? body.profiles : [];
  if (rawProfiles.length > 24) {
    return NextResponse.json({ error: 'Puedes publicar hasta 24 perfiles sociales.' }, { status: 400 });
  }

  const profiles: SocialProfileItem[] = [];
  const seenIds = new Set<string>();
  for (const [index, entry] of rawProfiles.entries()) {
    if (!entry || typeof entry !== 'object') {
      return NextResponse.json({ error: 'Revisa los datos de las redes sociales.' }, { status: 400 });
    }
    const record = entry as Record<string, unknown>;
    const label = typeof record.label === 'string' ? record.label.trim().slice(0, 60) : '';
    const iconKey = isSocialIconKey(record.iconKey) ? record.iconKey : 'globe';
    const normalizedUrl = normalizeHttpsUrl(record.url);
    if (!label) {
      return NextResponse.json({ error: `La red #${index + 1} necesita un nombre visible.` }, { status: 400 });
    }
    if (!normalizedUrl) {
      return NextResponse.json({ error: `La URL de «${label}» debe empezar por https://.` }, { status: 400 });
    }
    const finalUrl = iconKey === 'youtube' ? resolveOfficialYouTubeUrl(normalizedUrl) : normalizedUrl;
    const rawId = typeof record.id === 'string' && /^[a-z0-9_-]{1,64}$/i.test(record.id.trim())
      ? record.id.trim()
      : `social-${index + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${index + 1}` : rawId;
    seenIds.add(id);

    profiles.push({
      id,
      label,
      url: finalUrl,
      iconKey,
      enabled: record.enabled !== false,
      showInLanding: record.showInLanding !== false,
      showInFooter: record.showInFooter !== false,
    });
  }

  const defaultHashtags = Array.isArray(body.defaultHashtags)
    ? body.defaultHashtags
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => (item.startsWith('#') ? item : `#${item.replace(/\s+/g, '')}`))
        .slice(0, 12)
    : [];
  const shareIntroEs = typeof body.shareIntroEs === 'string' ? body.shareIntroEs.trim().slice(0, 400) : '';
  const shareIntroEn = typeof body.shareIntroEn === 'string' ? body.shareIntroEn.trim().slice(0, 400) : '';

  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from('site_social_links').upsert({
      setting_key: 'official',
      profiles,
      links: buildLegacyLinksFromProfiles(profiles),
      default_hashtags: defaultHashtags,
      share_intro_es: shareIntroEs,
      share_intro_en: shareIntroEn,
      updated_by: identity.userId,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'setting_key' });

    if (error) {
      return NextResponse.json({
        error: 'Aplica la migración 20261221010000_book_overrides_and_social_links.sql en Supabase para guardar las redes sociales dinámicas.',
      }, { status: 503 });
    }

    await admin.from('admin_audit_log').insert({
      actor_user_id: identity.userId,
      action: 'update',
      resource_type: 'social_links',
      resource_id: 'official',
    });

    revalidatePath('/[locale]', 'layout');
    revalidatePath('/[locale]', 'page');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar la configuración de redes sociales.' }, { status: 503 });
  }
}
