import 'server-only';

import { requireAdmin } from '@/lib/supabase/admin';

export function isInitialInstallMode(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();
  return !url || !serviceKey;
}

export async function assertInstallerAccess() {
  if (isInitialInstallMode()) {
    return { initialInstall: true, userId: null };
  }
  const identity = await requireAdmin(['owner']);
  return { initialInstall: false, userId: identity.userId };
}
