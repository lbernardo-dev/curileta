import 'server-only';

import crypto from 'node:crypto';

export interface PreviewTokenPayload {
  path: string;
  contentType?: string;
  contentId?: string;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 2 * 60 * 60;

function getSigningSecret(): string | null {
  const secret =
    process.env.PREVIEW_SIGNING_SECRET ||
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret && secret.trim().length >= 16) return secret.trim();
  if (process.env.NODE_ENV !== 'production') {
    return 'curileta-local-dev-preview-signing-key';
  }
  return null;
}

export function isSafeRelativePath(path: unknown): path is string {
  if (typeof path !== 'string') return false;
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path.length > 200 || /[\r\n\0]/.test(path)) return false;
  return true;
}

export function createPreviewToken(
  input: Omit<PreviewTokenPayload, 'exp'>,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): string | null {
  const secret = getSigningSecret();
  if (!secret || !isSafeRelativePath(input.path)) return null;

  const payload: PreviewTokenPayload = {
    path: input.path,
    ...(input.contentType ? { contentType: input.contentType } : {}),
    ...(input.contentId ? { contentId: input.contentId } : {}),
    exp: Math.floor(Date.now() / 1000) + Math.max(60, Math.min(ttlSeconds, 24 * 60 * 60)),
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyPreviewToken(token: string | null | undefined): PreviewTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const secret = getSigningSecret();
  if (!secret) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as PreviewTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (!isSafeRelativePath(parsed.path)) return null;
    return parsed;
  } catch {
    return null;
  }
}
