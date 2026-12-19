import 'server-only';

import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  consumeMemoryRateLimit,
  getClientIpFromHeaders,
  hashRateLimitIdentifier,
  type MemoryRateLimitBucket,
} from '@/lib/rate-limit-core';

const fallbackStore = new Map<string, MemoryRateLimitBucket>();

export interface ConsumeRateLimitOptions {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
  /**
   * Behaviour when Supabase is temporarily unavailable.
   * "deny" fails closed (auth endpoints); "memory" keeps a per-instance limit for public endpoints.
   */
  fallback?: 'deny' | 'memory';
}

export interface ConsumeRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  degraded: boolean;
}

export async function consumeRateLimit(options: ConsumeRateLimitOptions): Promise<ConsumeRateLimitResult> {
  const bucketKey = hashRateLimitIdentifier(options.scope, options.identifier);

  try {
    const { data, error } = await createSupabaseAdminClient().rpc('consume_rate_limit', {
      p_bucket_key: bucketKey,
      p_limit: options.limit,
      p_window_seconds: options.windowSeconds,
    });
    if (error) throw error;

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== 'boolean') {
      throw new Error('Invalid rate limit response');
    }

    return {
      allowed: row.allowed,
      remaining: Number(row.remaining) || 0,
      retryAfterSeconds: Number(row.retry_after_seconds) || 0,
      degraded: false,
    };
  } catch {
    if (options.fallback === 'deny') {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: 30,
        degraded: true,
      };
    }

    const decision = consumeMemoryRateLimit(
      fallbackStore,
      bucketKey,
      options.limit,
      options.windowSeconds * 1000,
    );
    return { ...decision, degraded: true };
  }
}

export { getClientIpFromHeaders };
