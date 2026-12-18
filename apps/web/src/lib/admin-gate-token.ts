export const ADMIN_GATE_COOKIE = 'curileta-admin-gate';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSigningSecret(): string {
  return (
    process.env.ADMIN_GATE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    ''
  );
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createAdminGateCookieValue(ttlMs = DEFAULT_TTL_MS): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) throw new Error('Falta clave de firma en el servidor.');
  const expiresAt = Date.now() + ttlMs;
  const payload = String(expiresAt);
  const sig = await hmacSign(payload, secret);
  return `${payload}.${sig}`;
}

export async function verifyAdminGateCookieValue(cookieValue: string | undefined): Promise<boolean> {
  if (!cookieValue) return false;
  const secret = getSigningSecret();
  if (!secret) return false;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return false;
  const [expiresStr, sig] = parts;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = await hmacSign(expiresStr, secret);
  return timingSafeHexEqual(sig, expected);
}
