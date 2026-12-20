import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('official identity links have one source of truth and retired YouTube handles are rejected', async () => {
  const identity = await read('apps/web/src/lib/site-identity.ts');
  const footer = await read('apps/web/src/components/Footer.tsx');

  assert.match(identity, /@AventurasdeCurileta/);
  assert.match(identity, /RETIRED_YOUTUBE_HANDLES/);
  assert.match(footer, /resolveOfficialYouTubeUrl/);
  assert.doesNotMatch(footer, /youtube\.com\/@curileta/);
});

test('homepage metadata is parent-focused and does not query CMS only for keywords', async () => {
  const home = await read('apps/web/src/app/[locale]/page.tsx');
  const metadata = home.slice(home.indexOf('generateMetadata'), home.indexOf('export default async function HomePage'));

  assert.match(metadata, /doce juegos educativos sin registro/);
  assert.doesNotMatch(metadata, /cmsProvider|getPublicDestinations|keywords:/);
});

test('key marketing pages use canonical hreflang metadata helper', async () => {
  for (const page of ['fondos', 'colaboraciones', 'novedades', 'prensa', 'accesibilidad']) {
    const source = await read(`apps/web/src/app/[locale]/${page}/page.tsx`);
    assert.match(source, /buildPageMetadata/, page);
  }
});

test('public AI and FAQ copy does not invent books, characters or release cadence', async () => {
  const [llms, llmsFull, faq] = await Promise.all([
    read('apps/web/public/llms.txt'),
    read('apps/web/public/llms-full.txt'),
    read('apps/web/src/features/home/HomeFaqSection.tsx'),
  ]);
  const combined = `${llms}\n${llmsFull}\n${faq}`;

  assert.doesNotMatch(combined, /celebrated collection|select bookshops|regular monthly schedule/);
  assert.doesNotMatch(combined, /colección de libros ilustrados de tapa dura disponibles internacionalmente en Amazon y librerías/);
  assert.match(llms, /único libro publicado/);
  assert.match(llmsFull, /doce juegos educativos sin registro/i);
});
