import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  consumeMemoryRateLimit,
  getClientIpFromHeaders,
  hashRateLimitIdentifier,
} from '../src/lib/rate-limit-core.ts';

test('hashes scope and identifier without exposing raw IP addresses', () => {
  const first = hashRateLimitIdentifier('contact:submit', '203.0.113.42');
  const repeated = hashRateLimitIdentifier(' CONTACT:SUBMIT ', '203.0.113.42');
  const otherScope = hashRateLimitIdentifier('forms:get', '203.0.113.42');
  const otherClient = hashRateLimitIdentifier('contact:submit', '198.51.100.7');

  assert.match(first, /^[a-f0-9]{64}$/);
  assert.equal(first, repeated);
  assert.notEqual(first, otherScope);
  assert.notEqual(first, otherClient);
  assert.ok(!first.includes('203.0.113.42'));
});

test('extracts the first forwarded client IP with safe fallbacks', () => {
  assert.equal(
    getClientIpFromHeaders(new Headers({ 'x-forwarded-for': ' 203.0.113.42, 10.0.0.1 ', 'x-real-ip': '198.51.100.7' })),
    '203.0.113.42',
  );
  assert.equal(getClientIpFromHeaders(new Headers({ 'x-real-ip': '198.51.100.7' })), '198.51.100.7');
  assert.equal(getClientIpFromHeaders(new Headers()), 'anonymous');
  assert.equal(getClientIpFromHeaders(new Headers({ 'x-forwarded-for': '   ' })), 'anonymous');
});

test('enforces the fixed window in the local memory fallback', () => {
  const store = new Map();
  const now = 1_760_000_000_000;

  assert.deepEqual(consumeMemoryRateLimit(store, 'bucket-a', 3, 60_000, now), {
    allowed: true,
    remaining: 2,
    retryAfterSeconds: 0,
  });
  assert.deepEqual(consumeMemoryRateLimit(store, 'bucket-a', 3, 60_000, now + 1), {
    allowed: true,
    remaining: 1,
    retryAfterSeconds: 0,
  });
  assert.deepEqual(consumeMemoryRateLimit(store, 'bucket-a', 3, 60_000, now + 2), {
    allowed: true,
    remaining: 0,
    retryAfterSeconds: 0,
  });
  assert.deepEqual(consumeMemoryRateLimit(store, 'bucket-a', 3, 60_000, now + 3), {
    allowed: false,
    remaining: 0,
    retryAfterSeconds: 60,
  });

  assert.equal(consumeMemoryRateLimit(store, 'bucket-b', 3, 60_000, now + 3).allowed, true);
  assert.deepEqual(consumeMemoryRateLimit(store, 'bucket-a', 3, 60_000, now + 60_000), {
    allowed: true,
    remaining: 2,
    retryAfterSeconds: 0,
  });
});

test('cleans expired fallback buckets when the local store grows', () => {
  const store = new Map();
  const now = 2_000_000_000_000;
  for (let index = 0; index < 2001; index += 1) {
    store.set(`bucket-${index}`, { count: 1, resetAt: now - 1 });
  }
  const decision = consumeMemoryRateLimit(store, 'bucket-active', 5, 60_000, now);
  assert.equal(decision.allowed, true);
  assert.equal(store.size, 1);
});
