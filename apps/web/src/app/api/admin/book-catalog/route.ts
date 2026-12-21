import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { cmsProvider } from '@/lib/cms';
import { requireAdmin } from '@/lib/supabase/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { getBookCatalogSettings } from '@/lib/book-catalog.server';
import type { BookAPlusPanelOverride, CanonicalBookOverride, UpcomingBookRecord } from '@/lib/book-catalog';
import { CURILETA_BOOK_APLUS, CURILETA_BOOK_BACK_COVER, getBookCoverImage } from '@/lib/book-art';
import { isSiteMediaAsset, removeSiteMediaAsset } from '@/lib/site-media.server';

const localized = (value: unknown, required: boolean, maxLen = 500) => Boolean(value && typeof value === 'object'
  && ['es', 'en'].every((language) => typeof (value as Record<string, unknown>)[language] === 'string'
    && ((value as Record<string, string>)[language].length <= maxLen)
    && (!required || Boolean((value as Record<string, string>)[language].trim()))));

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isLocalPublicImage(value: string): boolean {
  return value.startsWith('/images/') && !value.includes('..');
}

function validateLocalizedPair(value: unknown, maxLen = 500): { es: string; en: string } | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const es = typeof record.es === 'string' ? record.es.trim().slice(0, maxLen) : '';
  const en = typeof record.en === 'string' ? record.en.trim().slice(0, maxLen) : '';
  if (!es && !en) return undefined;
  return { es: es || en, en: en || es };
}

function collectBookOverrideMediaPaths(overrides: Record<string, CanonicalBookOverride> | undefined): Array<{ path: string; prefix: 'books/covers' | 'books/back-covers' | 'books/aplus' }> {
  if (!overrides) return [];
  const items: Array<{ path: string; prefix: 'books/covers' | 'books/back-covers' | 'books/aplus' }> = [];
  for (const override of Object.values(overrides)) {
    if (override.coverImagePath) items.push({ path: override.coverImagePath, prefix: 'books/covers' });
    if (override.backCoverImagePath) items.push({ path: override.backCoverImagePath, prefix: 'books/back-covers' });
    for (const panel of override.aPlusPanels || []) {
      if (panel.path) items.push({ path: panel.path, prefix: 'books/aplus' });
    }
  }
  return items;
}

export async function GET() {
  await requireAdmin(['owner', 'admin', 'editor']);
  const [books, settings] = await Promise.all([cmsProvider.getBooks('es'), getBookCatalogSettings()]);
  let storageAvailable = true;
  let overridesColumnAvailable = true;
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from('book_catalog_settings').select('setting_key').limit(1);
    storageAvailable = !error;
    if (!error) {
      const colCheck = await admin.from('book_catalog_settings').select('book_overrides').limit(1);
      overridesColumnAvailable = !colCheck.error;
    } else {
      overridesColumnAvailable = false;
    }
  } catch {
    storageAvailable = false;
    overridesColumnAvailable = false;
  }

  return NextResponse.json({
    books: books.map((book) => {
      const resolvedCover = getBookCoverImage(book);
      return {
        id: book.id,
        slug: book.slug,
        title: { es: book.title.es, en: book.title.en || book.title.es },
        subtitle: { es: book.subtitle?.es || '', en: book.subtitle?.en || book.subtitle?.es || '' },
        description: { es: book.description.es, en: book.description.en || book.description.es },
        author: book.author || 'Sweety Taless',
        publisher: book.publisher || 'Las Aventuras de Curileta',
        ageRange: book.ageRange || '',
        pageCount: book.pageCount,
        publicationDate: book.publicationDate || '',
        publicationStatus: book.publicationStatus || 'published',
        isbn: book.isbn || [],
        languages: book.languages || ['Español'],
        format: { es: book.format?.es || '', en: book.format?.en || book.format?.es || '' },
        badge: { es: book.badge?.es || '', en: book.badge?.en || book.badge?.es || '' },
        purchaseLinks: book.purchaseLinks || [],
        coverImage: resolvedCover,
        defaultBackCover: CURILETA_BOOK_BACK_COVER,
        defaultAPlusPanels: CURILETA_BOOK_APLUS,
      };
    }),
    ...settings,
    storageAvailable,
    overridesColumnAvailable,
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PUT(request: Request) {
  const identity = await requireAdmin(['owner', 'admin', 'editor']);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 256_000) return NextResponse.json({ error: 'El formulario supera el tamaño permitido.' }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'El formulario no tiene un formato válido.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'El formulario no tiene un formato válido.' }, { status: 400 });
  }

  const featuredSlugs = Array.isArray(body.featuredBookSlugs) ? body.featuredBookSlugs : [];
  const incomingBooks = Array.isArray(body.upcomingBooks) ? body.upcomingBooks : [];
  if (featuredSlugs.length > 3 || featuredSlugs.some((slug) => typeof slug !== 'string') || incomingBooks.length > 12) {
    return NextResponse.json({ error: 'Selecciona hasta tres libros y registra hasta doce próximas aventuras.' }, { status: 400 });
  }

  const canonicalBooks = await cmsProvider.getBooks('es');
  const validCanonicalSlugs = new Set(canonicalBooks.map((book) => book.slug));
  const upcomingBooks: UpcomingBookRecord[] = [];
  for (const entry of incomingBooks) {
    if (!entry || typeof entry !== 'object') return NextResponse.json({ error: 'Revisa los datos de las próximas aventuras.' }, { status: 400 });
    const value = entry as Record<string, unknown>;
    if (typeof value.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) || value.slug.length > 80
      || !localized(value.title, true) || !localized(value.description, false)
      || (typeof value.publicationDate !== 'string' || (value.publicationDate && !/^\d{4}-\d{2}-\d{2}$/.test(value.publicationDate)))) {
      return NextResponse.json({ error: 'Cada aventura necesita título en español e inglés, y una fecha válida si se conoce.' }, { status: 400 });
    }
    const title = value.title as UpcomingBookRecord['title'];
    const description = value.description as UpcomingBookRecord['description'];
    if (value.isPublished !== undefined && typeof value.isPublished !== 'boolean') {
      return NextResponse.json({ error: 'Indica si cada próxima aventura está publicada o en borrador.' }, { status: 400 });
    }
    const coverImageUrl = value.coverImageUrl === undefined ? '' : value.coverImageUrl;
    const coverImagePath = value.coverImagePath === undefined ? '' : value.coverImagePath;
    const hasCoverImage = typeof coverImageUrl === 'string' && coverImageUrl.length > 0;
    if (typeof coverImageUrl !== 'string' || coverImageUrl.length > 2_048
      || typeof coverImagePath !== 'string' || coverImagePath.length > 240
      || (hasCoverImage && !isLocalPublicImage(coverImageUrl) && (!coverImagePath || !isSiteMediaAsset(coverImageUrl, coverImagePath, 'books/upcoming')))) {
      return NextResponse.json({ error: 'La cubierta debe pertenecer a la biblioteca de imágenes del sitio.' }, { status: 400 });
    }

    const subtitle = validateLocalizedPair(value.subtitle, 200);
    const theme = validateLocalizedPair(value.theme, 120);
    const badge = validateLocalizedPair(value.badge, 80);
    const ageRange = typeof value.ageRange === 'string' && value.ageRange.length <= 60 ? value.ageRange.trim() : undefined;
    const pageCount = typeof value.pageCount === 'number' && Number.isFinite(value.pageCount) && value.pageCount >= 0 && value.pageCount <= 5000
      ? Math.round(value.pageCount)
      : undefined;
    const externalUrl = typeof value.externalUrl === 'string' && value.externalUrl.length <= 1024 && (!value.externalUrl.trim() || isSafeHttpsUrl(value.externalUrl.trim()))
      ? value.externalUrl.trim() || undefined
      : undefined;
    const author = typeof value.author === 'string' && value.author.length <= 120 && value.author.trim()
      ? value.author.trim()
      : 'Sweety Taless';

    upcomingBooks.push({
      id: `upcoming-${value.slug}`,
      slug: value.slug,
      title: { es: title.es.trim(), en: title.en.trim() },
      subtitle,
      description: { es: description.es.trim(), en: description.en.trim() },
      theme,
      badge,
      ageRange,
      pageCount,
      externalUrl,
      author,
      publicationDate: (value.publicationDate as string) || '',
      isPublished: value.isPublished !== false,
      coverImageUrl,
      coverImagePath,
    });
  }

  // Validate canonical published book overrides
  const rawOverrides = body.bookOverrides && typeof body.bookOverrides === 'object' && !Array.isArray(body.bookOverrides)
    ? (body.bookOverrides as Record<string, unknown>)
    : {};
  const bookOverrides: Record<string, CanonicalBookOverride> = {};
  for (const [slug, rawEntry] of Object.entries(rawOverrides)) {
    if (!validCanonicalSlugs.has(slug) || !rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue;
    const entry = rawEntry as Record<string, unknown>;
    const coverImageUrl = typeof entry.coverImageUrl === 'string' ? entry.coverImageUrl.trim() : '';
    const coverImagePath = typeof entry.coverImagePath === 'string' ? entry.coverImagePath.trim() : '';
    if (coverImageUrl && !isLocalPublicImage(coverImageUrl) && !isSiteMediaAsset(coverImageUrl, coverImagePath, 'books/covers')) {
      return NextResponse.json({ error: `La portada de «${slug}» no pertenece a la biblioteca de imágenes válida.` }, { status: 400 });
    }
    const backCoverImageUrl = typeof entry.backCoverImageUrl === 'string' ? entry.backCoverImageUrl.trim() : '';
    const backCoverImagePath = typeof entry.backCoverImagePath === 'string' ? entry.backCoverImagePath.trim() : '';
    if (backCoverImageUrl && !isLocalPublicImage(backCoverImageUrl) && !isSiteMediaAsset(backCoverImageUrl, backCoverImagePath, 'books/back-covers')) {
      return NextResponse.json({ error: `La contraportada de «${slug}» no pertenece a la biblioteca de imágenes válida.` }, { status: 400 });
    }

    const aPlusPanels: BookAPlusPanelOverride[] = [];
    if (Array.isArray(entry.aPlusPanels)) {
      for (const [idx, rawPanel] of entry.aPlusPanels.slice(0, 10).entries()) {
        if (!rawPanel || typeof rawPanel !== 'object') continue;
        const panel = rawPanel as Record<string, unknown>;
        const src = typeof panel.src === 'string' ? panel.src.trim() : '';
        const path = typeof panel.path === 'string' ? panel.path.trim() : '';
        if (!src) continue;
        if (!isLocalPublicImage(src) && !isSiteMediaAsset(src, path, 'books/aplus')) {
          return NextResponse.json({ error: 'Una de las imágenes A+ no pertenece a la biblioteca válida.' }, { status: 400 });
        }
        aPlusPanels.push({
          id: typeof panel.id === 'string' && panel.id.trim() ? panel.id.trim().slice(0, 80) : `aplus-${idx + 1}`,
          src,
          ...(path ? { path } : {}),
          ...(typeof panel.width === 'number' && panel.width > 0 ? { width: Math.round(panel.width) } : {}),
          ...(typeof panel.height === 'number' && panel.height > 0 ? { height: Math.round(panel.height) } : {}),
          title: validateLocalizedPair(panel.title, 160) || { es: `Imagen ${idx + 1}`, en: `Image ${idx + 1}` },
          alt: validateLocalizedPair(panel.alt, 300) || { es: `Ilustración A+ ${idx + 1}`, en: `A+ illustration ${idx + 1}` },
        });
      }
    }

    const purchaseLinks = Array.isArray(entry.purchaseLinks)
      ? entry.purchaseLinks
          .slice(0, 12)
          .flatMap((rawLink) => {
            if (!rawLink || typeof rawLink !== 'object') return [];
            const link = rawLink as Record<string, unknown>;
            const storeName = typeof link.storeName === 'string' ? link.storeName.trim().slice(0, 80) : '';
            const url = typeof link.url === 'string' ? link.url.trim() : '';
            if (!storeName || !isSafeHttpsUrl(url)) return [];
            return [{ storeName, url }];
          })
      : undefined;

    const isbn = Array.isArray(entry.isbn)
      ? entry.isbn.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((s) => s.trim().slice(0, 32)).slice(0, 8)
      : undefined;
    const languages = Array.isArray(entry.languages)
      ? entry.languages.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((s) => s.trim().slice(0, 40)).slice(0, 8)
      : undefined;
    const pubDate = typeof entry.publicationDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.publicationDate.trim())
      ? entry.publicationDate.trim()
      : undefined;
    const pubStatus = entry.publicationStatus === 'published' || entry.publicationStatus === 'coming-soon'
      ? entry.publicationStatus
      : undefined;

    bookOverrides[slug] = {
      ...(localized(entry.title, true, 160) ? { title: validateLocalizedPair(entry.title, 160) } : {}),
      ...(validateLocalizedPair(entry.subtitle, 220) ? { subtitle: validateLocalizedPair(entry.subtitle, 220) } : {}),
      ...(validateLocalizedPair(entry.description, 2000) ? { description: validateLocalizedPair(entry.description, 2000) } : {}),
      ...(typeof entry.author === 'string' && entry.author.trim() ? { author: entry.author.trim().slice(0, 120) } : {}),
      ...(typeof entry.publisher === 'string' && entry.publisher.trim() ? { publisher: entry.publisher.trim().slice(0, 120) } : {}),
      ...(typeof entry.ageRange === 'string' && entry.ageRange.trim() ? { ageRange: entry.ageRange.trim().slice(0, 60) } : {}),
      ...(typeof entry.pageCount === 'number' && Number.isFinite(entry.pageCount) && entry.pageCount > 0 && entry.pageCount <= 5000 ? { pageCount: Math.round(entry.pageCount) } : {}),
      ...(pubDate ? { publicationDate: pubDate } : {}),
      ...(pubStatus ? { publicationStatus: pubStatus } : {}),
      ...(isbn ? { isbn } : {}),
      ...(languages ? { languages } : {}),
      ...(validateLocalizedPair(entry.format, 120) ? { format: validateLocalizedPair(entry.format, 120) } : {}),
      ...(validateLocalizedPair(entry.badge, 80) ? { badge: validateLocalizedPair(entry.badge, 80) } : {}),
      ...(purchaseLinks ? { purchaseLinks } : {}),
      ...(coverImageUrl ? { coverImageUrl, ...(coverImagePath ? { coverImagePath } : {}) } : {}),
      ...(validateLocalizedPair(entry.coverImageAlt, 300) ? { coverImageAlt: validateLocalizedPair(entry.coverImageAlt, 300) } : {}),
      ...(backCoverImageUrl ? { backCoverImageUrl, ...(backCoverImagePath ? { backCoverImagePath } : {}) } : {}),
      ...(validateLocalizedPair(entry.backCoverImageAlt, 300) ? { backCoverImageAlt: validateLocalizedPair(entry.backCoverImageAlt, 300) } : {}),
      ...(aPlusPanels.length ? { aPlusPanels } : {}),
    };
  }

  const upcomingSlugs = new Set(upcomingBooks.filter((book) => book.isPublished).map((book) => book.slug));
  const uniqueFeatured = [...new Set(featuredSlugs as string[])];
  if (uniqueFeatured.some((slug) => !validCanonicalSlugs.has(slug) && !upcomingSlugs.has(slug))) {
    return NextResponse.json({ error: 'La portada solo puede mostrar libros existentes en el catálogo.' }, { status: 400 });
  }
  if (new Set(upcomingBooks.map((book) => book.slug)).size !== upcomingBooks.length
    || upcomingBooks.some((book) => validCanonicalSlugs.has(book.slug))) {
    return NextResponse.json({ error: 'Cada próxima aventura necesita un identificador único.' }, { status: 400 });
  }

  const rawChapters = body.bookChapters && typeof body.bookChapters === 'object' && !Array.isArray(body.bookChapters)
    ? (body.bookChapters as Record<string, unknown>)
    : {};
  const bookChapters: Record<string, Array<{ id: string; number: number; title: { es: string; en: string }; audioUrl?: string; audioPath?: string; duration?: string }>> = {};
  for (const [slug, list] of Object.entries(rawChapters)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Array.isArray(list)) continue;
    bookChapters[slug] = list.slice(0, 40).flatMap((entry, idx) => {
      if (!entry || typeof entry !== 'object') return [];
      const ch = entry as Record<string, unknown>;
      if (!localized(ch.title, true)) return [];
      const chTitle = ch.title as { es: string; en: string };
      const audioUrl = typeof ch.audioUrl === 'string' && ch.audioUrl.startsWith('https://') ? ch.audioUrl.trim() : '';
      const audioPath = typeof ch.audioPath === 'string' ? ch.audioPath.trim() : '';
      const duration = typeof ch.duration === 'string' ? ch.duration.trim().slice(0, 20) : '';
      const num = typeof ch.number === 'number' && Number.isInteger(ch.number) && ch.number > 0 ? ch.number : idx + 1;
      return [{
        id: typeof ch.id === 'string' && ch.id.trim() ? ch.id.trim().slice(0, 80) : `ch-${idx + 1}`,
        number: num,
        title: { es: chTitle.es.trim(), en: chTitle.en.trim() },
        ...(audioUrl ? { audioUrl } : {}),
        ...(audioPath ? { audioPath } : {}),
        ...(duration ? { duration } : {}),
      }];
    });
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data: existingSettings } = await admin.from('book_catalog_settings')
      .select('upcoming_books, book_overrides')
      .eq('setting_key', 'homepage')
      .maybeSingle();

    const previousUpcomingPaths = Array.isArray(existingSettings?.upcoming_books)
      ? existingSettings.upcoming_books.flatMap((entry: unknown) => {
        if (!entry || typeof entry !== 'object') return [];
        const path = (entry as Record<string, unknown>).coverImagePath;
        return typeof path === 'string' ? [path] : [];
      })
      : [];
    const nextUpcomingPaths = new Set(upcomingBooks.map((book) => book.coverImagePath).filter(Boolean));

    const previousOverrideMedia = collectBookOverrideMediaPaths(existingSettings?.book_overrides as Record<string, CanonicalBookOverride> | undefined);
    const nextOverridePaths = new Set(collectBookOverrideMediaPaths(bookOverrides).map((item) => item.path));

    const upsertPayload: Record<string, unknown> = {
      setting_key: 'homepage',
      featured_book_slugs: uniqueFeatured,
      upcoming_books: upcomingBooks,
      book_chapters: bookChapters,
      book_overrides: bookOverrides,
      updated_by: identity.userId,
      updated_at: new Date().toISOString(),
    };

    const { error } = await admin.from('book_catalog_settings').upsert(upsertPayload, { onConflict: 'setting_key' });
    if (error) {
      // If book_overrides column migration hasn't been applied yet, inform admin clearly.
      if (String(error.message || '').includes('book_overrides')) {
        return NextResponse.json({
          error: 'Aplica la migración 20261221010000_book_overrides_and_social_links.sql en Supabase para guardar cambios del libro publicado.',
        }, { status: 503 });
      }
      throw error;
    }

    await Promise.allSettled([
      ...previousUpcomingPaths
        .filter((path: string) => !nextUpcomingPaths.has(path))
        .map((path: string) => removeSiteMediaAsset(path, 'books/upcoming')),
      ...previousOverrideMedia
        .filter((item) => !nextOverridePaths.has(item.path))
        .map((item) => removeSiteMediaAsset(item.path, item.prefix)),
    ]);

    await admin.from('admin_audit_log').insert({
      actor_user_id: identity.userId,
      action: 'update',
      resource_type: 'book_catalog',
      resource_id: 'homepage',
    });

    revalidatePath('/[locale]', 'page');
    revalidatePath('/[locale]/libros', 'page');
    revalidatePath('/[locale]/libros/[slug]', 'page');
    revalidatePath('/[locale]/novedades', 'page');
    revalidatePath('/[locale]/autora', 'page');
    revalidatePath('/[locale]/autora/[slug]', 'page');
    revalidatePath('/sitemap.xml');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar el catálogo. Comprueba que la migración de gestión de libros esté aplicada.' }, { status: 503 });
  }
}
