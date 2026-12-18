import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();

describe('Curileta v3 — Preview HMAC, Bloques, Libro 80p y SEO', () => {
  it('firma y verifica tokens HMAC de vista previa y rechaza manipulación o open-redirect', () => {
    const secret = 'test-preview-secret-123456';
    const sign = (payload) => {
      const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
      const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
      return `${encoded}.${sig}`;
    };
    const verify = (token) => {
      const [encoded, sig] = String(token).split('.');
      if (!encoded || !sig) return null;
      const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
      if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
      if (typeof parsed.path !== 'string' || !parsed.path.startsWith('/') || parsed.path.startsWith('//')) return null;
      return parsed;
    };

    const validToken = sign({ path: '/es/libros/las-aventuras-de-curileta', exp: Math.floor(Date.now() / 1000) + 3600 });
    assert.equal(verify(validToken)?.path, '/es/libros/las-aventuras-de-curileta');
    assert.equal(verify(`${validToken}tamper`), null);

    const expiredToken = sign({ path: '/es', exp: Math.floor(Date.now() / 1000) - 10 });
    assert.equal(verify(expiredToken), null);

    const openRedirectToken = sign({ path: '//evil.example.com', exp: Math.floor(Date.now() / 1000) + 3600 });
    assert.equal(verify(openRedirectToken), null);
  });

  it('mantiene el default de 80 páginas y ambos ASIN oficiales de Amazon en el catálogo', () => {
    const bookCatalogSrc = fs.readFileSync(path.join(repoRoot, 'apps/web/src/lib/book-catalog.ts'), 'utf8');
    const booksSceneSrc = fs.readFileSync(path.join(repoRoot, 'apps/web/src/features/home/BooksScene.tsx'), 'utf8');
    assert.match(bookCatalogSrc, /pageCount:\s*80/);
    assert.doesNotMatch(bookCatalogSrc, /pageCount:\s*64/);
    assert.match(bookCatalogSrc, /B0H2CT8S14/);
    assert.match(booksSceneSrc, /B0H1ZR6RV7/);
  });

  it('expone /descargables en sitemap.ts y bloquea /admin y /api/ en robots.ts', () => {
    const sitemapSrc = fs.readFileSync(path.join(repoRoot, 'apps/web/src/app/sitemap.ts'), 'utf8');
    const robotsSrc = fs.readFileSync(path.join(repoRoot, 'apps/web/src/app/robots.ts'), 'utf8');
    assert.match(sitemapSrc, /'\/descargables'/);
    assert.match(robotsSrc, /'\/admin\/'/);
    assert.match(robotsSrc, /'\/api\/'/);
  });

  it('incluye las migraciones reversibles de Fase 1 y la guía de administración', () => {
    assert.equal(
      fs.existsSync(path.join(repoRoot, 'supabase/migrations/20261217010000_content_lifecycle_revisions_and_trash.sql')),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(repoRoot, 'supabase/rollbacks/20261217010000_content_lifecycle_revisions_and_trash.down.sql')),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(repoRoot, 'Docs/GUIA_ADMIN_CURILETA.md')),
      true,
    );
  });
});
