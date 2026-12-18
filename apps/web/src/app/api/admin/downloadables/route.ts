import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  DOWNLOADABLE_KINDS,
  DOWNLOADABLE_SEASONS,
  listAdminDownloadables,
} from '@/lib/downloadables.server';

const noStore = { 'Cache-Control': 'private, no-store' };

export async function GET(request: NextRequest) {
  await requireAdmin(['owner', 'admin', 'editor']);
  const includeDeleted = request.nextUrl.searchParams.get('includeDeleted') === 'true';
  try {
    const items = await listAdminDownloadables(includeDeleted);
    return NextResponse.json({ success: true, items }, { headers: noStore });
  } catch {
    return NextResponse.json(
      { success: false, error: 'No se pudieron cargar los descargables unificados.' },
      { status: 503, headers: noStore },
    );
  }
}

export async function POST(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  const body = await readBody(request);
  if (!body) return NextResponse.json({ success: false, error: 'Formato inválido.' }, { status: 400, headers: noStore });

  const normalized = normalizeDownloadable(body);
  if (!normalized) {
    return NextResponse.json({ success: false, error: 'Revisa el slug, tipo, temporada y títulos ES/EN.' }, { status: 400, headers: noStore });
  }

  const { data, error } = await createSupabaseAdminClient()
    .from('downloadable_resources')
    .insert({ ...normalized, created_by: identity.userId, updated_by: identity.userId })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { success: false, error: error.code === '23505' ? 'Ya existe un descargable con ese slug.' : 'No se pudo guardar.' },
      { status: error.code === '23505' ? 409 : 500, headers: noStore },
    );
  }

  revalidateDownloadables();
  return NextResponse.json({ success: true, item: data }, { status: 201, headers: noStore });
}

export async function PUT(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  const body = await readBody(request);
  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  if (!body || !id) {
    return NextResponse.json({ success: false, error: 'Identificador requerido.' }, { status: 400, headers: noStore });
  }

  const normalized = normalizeDownloadable(body);
  if (!normalized) {
    return NextResponse.json({ success: false, error: 'Revisa el slug, tipo, temporada y títulos ES/EN.' }, { status: 400, headers: noStore });
  }

  const { data, error } = await createSupabaseAdminClient()
    .from('downloadable_resources')
    .update({ ...normalized, updated_by: identity.userId, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'No se pudo actualizar el descargable.' }, { status: 500, headers: noStore });
  }

  revalidateDownloadables();
  return NextResponse.json({ success: true, item: data }, { headers: noStore });
}

export async function DELETE(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ success: false, error: 'Identificador requerido.' }, { status: 400, headers: noStore });

  const { error } = await createSupabaseAdminClient()
    .from('downloadable_resources')
    .update({ deleted_at: new Date().toISOString(), status: 'archived', updated_by: identity.userId })
    .eq('id', id);

  if (error) return NextResponse.json({ success: false, error: 'No se pudo mover a la papelera.' }, { status: 500, headers: noStore });
  revalidateDownloadables();
  return NextResponse.json({ success: true }, { headers: noStore });
}

export async function PATCH(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  const body = await readBody(request);
  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  if (!id) return NextResponse.json({ success: false, error: 'Identificador requerido.' }, { status: 400, headers: noStore });

  const { error } = await createSupabaseAdminClient()
    .from('downloadable_resources')
    .update({ deleted_at: null, status: 'draft', updated_by: identity.userId, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return NextResponse.json({ success: false, error: 'No se pudo restaurar.' }, { status: 500, headers: noStore });
  revalidateDownloadables();
  return NextResponse.json({ success: true }, { headers: noStore });
}

function revalidateDownloadables() {
  revalidatePath('/es/descargables');
  revalidatePath('/en/descargables');
  revalidatePath('/es');
  revalidatePath('/en');
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function normalizeDownloadable(body: Record<string, unknown>) {
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const resourceKind = typeof body.resource_kind === 'string' ? body.resource_kind : '';
  const seasonKey = typeof body.season_key === 'string' ? body.season_key : 'all';
  const ageRange = typeof body.age_range === 'string' ? body.age_range : 'all';
  const localeScope = typeof body.locale_scope === 'string' ? body.locale_scope : 'both';
  const status = typeof body.status === 'string' ? body.status : 'draft';
  const title = body.title as { es?: unknown; en?: unknown } | undefined;
  const description = (body.description as { es?: unknown; en?: unknown } | undefined) || { es: '', en: '' };

  if (
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    !DOWNLOADABLE_KINDS.includes(resourceKind as (typeof DOWNLOADABLE_KINDS)[number]) ||
    !DOWNLOADABLE_SEASONS.includes(seasonKey as (typeof DOWNLOADABLE_SEASONS)[number]) ||
    !['all', '3-5', '6-8', '9-12'].includes(ageRange) ||
    !['both', 'es', 'en'].includes(localeScope) ||
    !['draft', 'published', 'archived'].includes(status) ||
    !title ||
    typeof title.es !== 'string' ||
    typeof title.en !== 'string' ||
    !title.es.trim() ||
    !title.en.trim()
  ) {
    return null;
  }

  return {
    slug,
    resource_kind: resourceKind,
    season_key: seasonKey,
    event_id: typeof body.event_id === 'string' && body.event_id ? body.event_id : null,
    character_slug: typeof body.character_slug === 'string' && body.character_slug ? body.character_slug.trim() : null,
    age_range: ageRange,
    locale_scope: localeScope,
    title: { es: title.es.trim().slice(0, 120), en: title.en.trim().slice(0, 120) },
    description: {
      es: typeof description.es === 'string' ? description.es.trim().slice(0, 500) : '',
      en: typeof description.en === 'string' ? description.en.trim().slice(0, 500) : '',
    },
    file_url: typeof body.file_url === 'string' ? body.file_url.trim() : '',
    file_path: typeof body.file_path === 'string' ? body.file_path.trim() : '',
    thumbnail_webp_url: typeof body.thumbnail_webp_url === 'string' ? body.thumbnail_webp_url.trim() : '',
    thumbnail_webp_path: typeof body.thumbnail_webp_path === 'string' ? body.thumbnail_webp_path.trim() : '',
    dimensions: typeof body.dimensions === 'string' ? body.dimensions.trim().slice(0, 32) : '',
    sort_order: typeof body.sort_order === 'number' && Number.isInteger(body.sort_order) ? Math.max(0, Math.min(10000, body.sort_order)) : 0,
    is_featured: Boolean(body.is_featured),
    status,
    starts_at: typeof body.starts_at === 'string' && body.starts_at ? body.starts_at : null,
    ends_at: typeof body.ends_at === 'string' && body.ends_at ? body.ends_at : null,
  };
}
