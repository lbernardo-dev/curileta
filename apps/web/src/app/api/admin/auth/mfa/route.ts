import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET() {
  await requireAdmin();
  const auth = await createSupabaseServerClient();
  const [{ data: factors }, { data: aal }] = await Promise.all([
    auth.auth.mfa.listFactors(),
    auth.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  const totpFactors = (factors?.totp || []).map((f) => ({
    id: f.id,
    friendlyName: f.friendly_name || 'App Autenticadora',
    status: f.status,
    createdAt: f.created_at,
  }));

  return NextResponse.json(
    {
      enabled: totpFactors.some((f) => f.status === 'verified'),
      currentLevel: aal?.currentLevel || 'aal1',
      factors: totpFactors,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function DELETE(request: NextRequest) {
  await requireAdmin();
  let factorId = '';
  try {
    const body = (await request.json()) as { factorId?: unknown };
    if (typeof body.factorId === 'string') factorId = body.factorId.trim();
  } catch {
    return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });
  }

  if (!factorId) {
    return NextResponse.json({ error: 'Falta el identificador del factor 2FA.' }, { status: 400 });
  }

  const auth = await createSupabaseServerClient();
  const { error } = await auth.auth.mfa.unenroll({ factorId });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
}
