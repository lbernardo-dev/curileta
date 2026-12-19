import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildContentSecurityPolicy } from '../src/lib/security-headers.ts';

function parseDirectives(policy) {
  return new Map(
    policy.split(';').map((directive) => {
      const [name, ...sources] = directive.trim().split(/\s+/);
      return [name, sources];
    }),
  );
}

test('production nonce CSP keeps script execution strict', () => {
  const policy = buildContentSecurityPolicy({ nonce: 'bm9uY2UtdGVzdA==' });
  const directives = parseDirectives(policy);
  const scriptSrc = directives.get('script-src') || [];

  assert.ok(scriptSrc.includes("'nonce-bm9uY2UtdGVzdA=='"));
  assert.ok(scriptSrc.includes("'strict-dynamic'"));
  assert.ok(!scriptSrc.includes("'unsafe-inline'"));
  assert.ok(!scriptSrc.includes("'unsafe-eval'"));
  assert.ok(!policy.includes("'unsafe-eval'"));
  assert.equal(directives.get('script-src-attr')[0], "'none'");
  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('object-src'), ["'none'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('form-action'), ["'self'"]);
});

test('CSP never relies on unsafe-inline for scripts even without a nonce', () => {
  const scriptSrc = parseDirectives(buildContentSecurityPolicy()).get('script-src') || [];
  assert.ok(!scriptSrc.includes("'unsafe-inline'"));
  assert.ok(!scriptSrc.includes("'unsafe-eval'"));
  assert.ok(scriptSrc.includes("'self'"));
});

test('development CSP allows eval only in development and still forbids inline scripts', () => {
  const production = parseDirectives(buildContentSecurityPolicy({ nonce: 'abc' })).get('script-src') || [];
  const development = parseDirectives(
    buildContentSecurityPolicy({ nonce: 'abc', development: true }),
  ).get('script-src') || [];

  assert.ok(!production.includes("'unsafe-eval'"));
  assert.ok(development.includes("'unsafe-eval'"));
  assert.ok(!development.includes("'unsafe-inline'"));
});

test('CSP allows the expected video, Turnstile and analytics origins', () => {
  const directives = parseDirectives(buildContentSecurityPolicy({ nonce: 'abc' }));
  const scriptSrc = directives.get('script-src') || [];
  const frameSrc = directives.get('frame-src') || [];

  assert.ok(scriptSrc.includes('https://challenges.cloudflare.com'));
  assert.ok(scriptSrc.includes('https://www.youtube.com'));
  assert.ok(scriptSrc.includes('https://www.googletagmanager.com'));
  assert.ok(frameSrc.includes('https://www.youtube.com'));
  assert.ok(frameSrc.includes('https://challenges.cloudflare.com'));
});
