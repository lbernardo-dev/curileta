import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

const webRoot = new URL('../', import.meta.url);
const repoRoot = new URL('../../../', import.meta.url);

const readWeb = (relativePath) => readFile(new URL(relativePath, webRoot), 'utf8');
const readRepo = (relativePath) => readFile(new URL(relativePath, repoRoot), 'utf8');

const rateLimitedRoutes = [
  ['src/app/api/contact/route.ts', 'contact:submit', 5, 60, 'memory'],
  ['src/app/api/forms/[slug]/route.ts', 'forms:get', 30, 60, 'memory'],
  ['src/app/api/character-favorites/route.ts', 'character-favorites:vote', 30, 60, 'memory'],
  ['src/app/api/games/scores/route.ts', 'games:scores:post', 30, 60, 'memory'],
  ['src/app/api/admin/auth/login/route.ts', 'admin:auth:login', 5, 900, 'deny'],
  ['src/app/api/admin/auth/mfa/verify/route.ts', 'admin:auth:mfa-verify', 8, 300, 'deny'],
  ['src/app/api/admin/gate/recover/route.ts', 'admin:gate:recover', 3, 3600, 'deny'],
  ['src/app/api/gallery/[slug]/download/route.ts', 'gallery:download', 20, 60, 'memory'],
  ['src/app/api/masks/[slug]/download/route.ts', 'masks:download', 20, 60, 'memory'],
  ['src/app/api/event-printables/[slug]/download/route.ts', 'event-printables:download', 20, 60, 'memory'],
  ['src/app/api/downloadables/route.ts', 'downloadables:increment', 10, 60, 'memory'],
];

test('every throttled endpoint uses the shared rate limiter with its configured policy', async () => {
  for (const [path, scope, limit, windowSeconds, fallback] of rateLimitedRoutes) {
    const source = await readWeb(path);
    assert.match(source, /consumeRateLimit\(/, `${path} must call consumeRateLimit`);
    assert.ok(source.includes(`scope: '${scope}'`), `${path} must use scope ${scope}`);
    assert.ok(source.includes(`limit: ${limit},`), `${path} must use limit ${limit}`);
    assert.ok(source.includes(`windowSeconds: ${windowSeconds},`), `${path} must use window ${windowSeconds}`);
    assert.ok(source.includes(`fallback: '${fallback}'`), `${path} must use fallback ${fallback}`);
    assert.doesNotMatch(source, /new Map</, `${path} must not keep process-local rate limit maps`);
  }
});

test('downloadable increments are throttled and never cached', async () => {
  const source = await readWeb('src/app/api/downloadables/route.ts');
  const postHandler = source.slice(source.indexOf('export async function POST'));
  assert.match(postHandler, /consumeRateLimit\(/);
  assert.ok(postHandler.includes('Retry-After'));
  assert.ok(postHandler.includes('PRIVATE_API_NO_STORE'));
  assert.ok(postHandler.includes('Cache-Control'));
});

test('all /api/v1 routes set explicit cache headers for success and errors', async () => {
  const v1Root = new URL('src/app/api/v1/', webRoot);
  const entries = await readdir(v1Root, { recursive: true, withFileTypes: true });
  const routeFiles = entries
    .filter((entry) => entry.isFile() && entry.name === 'route.ts')
    .map((entry) => new URL(`${entry.parentPath}/${entry.name}`, 'file://'));

  assert.ok(routeFiles.length >= 11);
  for (const routeFile of routeFiles) {
    const source = await readFile(routeFile, 'utf8');
    const label = routeFile.pathname;
    assert.ok(source.includes('publicJsonHeaders'), `${label} omits publicJsonHeaders`);
    assert.ok(source.includes('noStoreJsonHeaders'), `${label} omits noStoreJsonHeaders`);
    assert.ok(!source.includes("'Cache-Control':"), `${label} should use the shared cache helper`);
  }
});

test('distributed rate limit migration is atomic, private and restricted to service_role', async () => {
  const sql = await readRepo('supabase/migrations/20261218050000_distributed_rate_limits.sql');
  assert.match(sql, /create table if not exists public\.rate_limit_buckets/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on public\.rate_limit_buckets from public, anon, authenticated/i);
  assert.match(sql, /grant all on public\.rate_limit_buckets to service_role/i);
  assert.match(sql, /on conflict \(bucket_key\) do update/i);
  assert.match(sql, /create or replace function public\.consume_rate_limit/i);
  assert.match(sql, /security definer/i);
  assert.match(sql, /set search_path = public/i);
  assert.match(sql, /revoke all on function public\.consume_rate_limit\(text, integer, integer\) from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.consume_rate_limit\(text, integer, integer\) to service_role/i);
  assert.doesNotMatch(sql, /\bip_address\b/i);
});

test('manifest and admin health checks know about the distributed limiter schema', async () => {
  const migrations = await readdir(new URL('supabase/migrations/', repoRoot));
  const latestMigration = migrations
    .filter((file) => /^\d{14}_.*\.sql$/.test(file))
    .sort()
    .at(-1);
  assert.ok(latestMigration);

  const manifest = await readWeb('src/lib/installer-manifest.ts');
  const schemaVersion = manifest.match(/export const SCHEMA_VERSION = '(\d+)'/)?.[1];
  assert.equal(schemaVersion, latestMigration.slice(0, 14));
  assert.match(manifest, /table: 'rate_limit_buckets'/);

  const systemPage = await readWeb('src/app/admin/(panel)/sistema/page.tsx');
  assert.match(systemPage, /\['rate_limit_buckets',/);
});

test('nonce CSP is centralized in the proxy and applied to dynamic HTML rendering', async () => {
  const proxy = await readWeb('src/proxy.ts');
  const nextConfig = await readWeb('next.config.ts');
  const localeLayout = await readWeb('src/app/[locale]/layout.tsx');

  assert.ok(proxy.includes('x-nonce'));
  assert.ok(proxy.includes('Content-Security-Policy'));
  assert.ok(proxy.includes('buildContentSecurityPolicy'));
  assert.ok(!nextConfig.includes("key: 'Content-Security-Policy'"));
  assert.ok(localeLayout.includes("export const dynamic = 'force-dynamic'"));
  assert.ok(localeLayout.includes('headers()'));
  assert.ok(localeLayout.includes('nonce={nonce}'));
});

test('inline scripts and JSON-LD include the request nonce', async () => {
  for (const path of [
    'src/components/RootDocument.tsx',
    'src/app/[locale]/layout.tsx',
    'src/app/[locale]/page.tsx',
    'src/app/[locale]/libros/[slug]/page.tsx',
    'src/app/[locale]/videos/page.tsx',
    'src/features/home/HomeFaqSection.tsx',
  ]) {
    const source = await readWeb(path);
    assert.match(source, /<script[\s\S]*?nonce=\{nonce\}/, `${path} must attach the nonce to inline scripts`);
  }

  const globalNotFound = await readWeb('src/app/global-not-found.tsx');
  assert.match(globalNotFound, /RootDocument[\s\S]*?nonce=\{nonce\}/);
  assert.match(globalNotFound, /headers\(\)/);
});
