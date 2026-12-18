import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { requireAdmin } from '@/lib/supabase/admin';

export const INSTALLER_UNLOCK_COOKIE = 'curileta-installer-unlock';

export function isInitialInstallMode(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();
  return !url || !serviceKey;
}

export function requiresInitialSetupToken(): boolean {
  return isInitialInstallMode() && Boolean(process.env.INSTALLER_SETUP_TOKEN?.trim());
}

export function signInstallerUnlockToken(): string {
  const token = process.env.INSTALLER_SETUP_TOKEN?.trim() || '';
  const exp = String(Date.now() + 1000 * 60 * 60 * 6);
  const sig = createHmac('sha256', token).update(exp).digest('hex');
  return `${exp}.${sig}`;
}

export function verifyInstallerUnlockCookie(value: string | undefined): boolean {
  const token = process.env.INSTALLER_SETUP_TOKEN?.trim();
  if (!token) return true;
  if (!value) return false;
  const parts = value.split('.');
  if (parts.length !== 2) return false;
  const [exp, sig] = parts;
  if (!Number.isFinite(Number(exp)) || Number(exp) < Date.now()) return false;
  const expected = createHmac('sha256', token).update(exp).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isInitialInstallerUnlocked(): Promise<boolean> {
  if (!requiresInitialSetupToken()) return true;
  const store = await cookies();
  return verifyInstallerUnlockCookie(store.get(INSTALLER_UNLOCK_COOKIE)?.value);
}

export async function assertInstallerAccess() {
  if (isInitialInstallMode()) {
    const unlocked = await isInitialInstallerUnlocked();
    if (!unlocked) {
      throw new Error('Se requiere verificar el código de instalación (2FA inicial).');
    }
    return { initialInstall: true, userId: null };
  }
  const identity = await requireAdmin(['owner']);
  return { initialInstall: false, userId: identity.userId };
}
