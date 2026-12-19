import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PRIVATE_API_NO_STORE,
  PUBLIC_API_CACHE_CONTROL,
  PUBLIC_API_SHORT_CACHE_CONTROL,
  noStoreJsonHeaders,
  publicJsonHeaders,
} from '../src/lib/api-cache.ts';

test('public API cache headers are explicit and CDN friendly', () => {
  assert.match(PUBLIC_API_CACHE_CONTROL, /^public, s-maxage=\d+, stale-while-revalidate=\d+$/);
  assert.match(PUBLIC_API_SHORT_CACHE_CONTROL, /^public, s-maxage=\d+, stale-while-revalidate=\d+$/);
  assert.equal(publicJsonHeaders()['Cache-Control'], PUBLIC_API_CACHE_CONTROL);
  assert.equal(publicJsonHeaders({ short: true })['Cache-Control'], PUBLIC_API_SHORT_CACHE_CONTROL);
});

test('private API responses disable shared and browser caching', () => {
  assert.equal(PRIVATE_API_NO_STORE, 'private, no-store');
  assert.equal(noStoreJsonHeaders()['Cache-Control'], PRIVATE_API_NO_STORE);
});
