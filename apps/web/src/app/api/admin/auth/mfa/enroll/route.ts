import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST() {
  const identity = await requireAdmin();
  const auth = await createSupabaseServerClient();

  // Clean up any previous unverified TOTP factors so enroll starts fresh
  const { data: existing } = await auth.auth.mfa.listFactors();
  for (const f of existing?.totp || []) {
    if (f.status !== 'verified') {
      await auth.auth.mfa.unenroll({ factorId: f.id });
    }
  }

  const { data, error } = await auth.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `Curileta (${identity.email})`,
    issuer: 'Curileta Admin',
  });

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || 'No se pudo iniciar la configuración 2FA.' },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
      uri: data.totp.uri,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
