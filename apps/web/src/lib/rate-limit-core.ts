import { createHash } from 'node:crypto';

export interface MemoryRateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Hashes scope + client identifier so raw IP addresses are never persisted. */
export function hashRateLimitIdentifier(scope: string, identifier: string): string {
  const normalizedScope = scope.trim().toLowerCase();
  const normalizedIdentifier = identifier.trim() || 'anonymous';
  return createHash('sha256').update(`${normalizedScope}:${normalizedIdentifier}`).digest('hex');
}

export function getClientIpFromHeaders(headers: Pick<Headers, 'get'>): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    'anonymous'
  );
}

/** Process-local fixed-window limiter used only as a degraded fallback. */
export function consumeMemoryRateLimit(
  store: Map<string, MemoryRateLimitBucket>,
  bucketKey: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitDecision {
  if (store.size > 2000) {
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) store.delete(key);
    }
  }

  const entry = store.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    store.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(limit - 1, 0), retryAfterSeconds: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: Math.max(limit - entry.count, 0),
    retryAfterSeconds: 0,
  };
}
