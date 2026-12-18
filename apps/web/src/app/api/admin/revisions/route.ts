import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  await requireAdmin(['owner', 'admin', 'editor']);
  const resourceType = request.nextUrl.searchParams.get('resourceType')?.trim();
  const resourceId = request.nextUrl.searchParams.get('resourceId')?.trim();

  if (!resourceType || !resourceId) {
    return NextResponse.json({ error: 'Indica tipo e identificador del recurso.' }, { status: 400 });
  }

  const { data, error } = await createSupabaseAdminClient()
    .from('content_revisions')
    .select('id, resource_type, resource_id, version_number, action, status, slug, payload, actor_user_id, created_at')
    .eq('resource_type', resourceType)
    .eq('resource_id', resourceId)
    .order('version_number', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: 'No se pudo consultar el historial de revisiones.' }, { status: 503 });
  }

  return NextResponse.json({ success: true, revisions: data || [] }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);

  let body: { revisionId?: string } | null = null;
  try {
    body = (await request.json()) as { revisionId?: string };
  } catch {
    body = null;
  }

  const revisionId = typeof body?.revisionId === 'string' ? body.revisionId.trim() : '';
  if (!revisionId) {
    return NextResponse.json({ error: 'Selecciona una revisión válida para revertir.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: revision, error: revError } = await admin
    .from('content_revisions')
    .select('id, resource_type, resource_id, status, slug, payload')
    .eq('id', revisionId)
    .maybeSingle();

  if (revError || !revision) {
    return NextResponse.json({ error: 'No se encontró la revisión solicitada.' }, { status: 404 });
  }

  const { error: updateError } = await admin
    .from('managed_content_entries')
    .update({
      payload: revision.payload,
      slug: revision.slug,
      status: revision.status,
      is_published: revision.status === 'published',
      is_deleted: false,
      deleted_at: null,
      updated_by: identity.userId,
      updated_at: new Date().toISOString(),
    })
    .eq('content_type', revision.resource_type)
    .eq('content_id', revision.resource_id);

  if (updateError) {
    return NextResponse.json({ error: 'No se pudo revertir el contenido a esa revisión.' }, { status: 500 });
  }

  await admin.from('admin_audit_log').insert({
    actor_user_id: identity.userId,
    action: 'revert',
    resource_type: revision.resource_type,
    resource_id: revision.resource_id,
  });

  revalidateTag('cms-content', 'max');
  revalidatePath('/', 'layout');

  return NextResponse.json({ success: true });
}
