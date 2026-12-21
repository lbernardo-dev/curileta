import 'server-only';

import type { Book, BookChapterAudio } from '@curileta/cms';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  EMPTY_BOOK_CATALOG_SETTINGS,
  mergeBookCatalog,
  type BookCatalogSettings,
  type CanonicalBookOverride,
} from './book-catalog';

interface BookCatalogRow {
  featured_book_slugs?: unknown;
  upcoming_books?: unknown;
  book_chapters?: unknown;
  book_overrides?: unknown;
}

export async function getBookCatalogSettings(): Promise<BookCatalogSettings> {
  try {
    const supabase = createSupabaseAdminClient();
    let resolvedData: BookCatalogRow | null = null;

    const fullResult = await supabase
      .from('book_catalog_settings')
      .select('featured_book_slugs, upcoming_books, book_chapters, book_overrides')
      .eq('setting_key', 'homepage')
      .maybeSingle();

    if (!fullResult.error) {
      resolvedData = fullResult.data as BookCatalogRow | null;
    } else {
      // Fallback for databases where book_overrides or book_chapters migrations have not been applied yet.
      const midResult = await supabase
        .from('book_catalog_settings')
        .select('featured_book_slugs, upcoming_books, book_chapters')
        .eq('setting_key', 'homepage')
        .maybeSingle();
      if (!midResult.error) {
        resolvedData = midResult.data as BookCatalogRow | null;
      } else {
        const legacyResult = await supabase
          .from('book_catalog_settings')
          .select('featured_book_slugs, upcoming_books')
          .eq('setting_key', 'homepage')
          .maybeSingle();
        if (legacyResult.error || !legacyResult.data) return EMPTY_BOOK_CATALOG_SETTINGS;
        resolvedData = legacyResult.data as BookCatalogRow | null;
      }
    }

    if (!resolvedData) return EMPTY_BOOK_CATALOG_SETTINGS;

    const upcomingBooks = Array.isArray(resolvedData.upcoming_books) ? resolvedData.upcoming_books : [];
    const rawChapters = resolvedData.book_chapters && typeof resolvedData.book_chapters === 'object' && !Array.isArray(resolvedData.book_chapters)
      ? (resolvedData.book_chapters as Record<string, unknown>)
      : {};
    const bookChapters: Record<string, BookChapterAudio[]> = {};
    for (const [slug, list] of Object.entries(rawChapters)) {
      if (!Array.isArray(list)) continue;
      bookChapters[slug] = list.filter(isBookChapterAudio);
    }

    const rawOverrides = resolvedData.book_overrides && typeof resolvedData.book_overrides === 'object' && !Array.isArray(resolvedData.book_overrides)
      ? (resolvedData.book_overrides as Record<string, unknown>)
      : {};
    const bookOverrides: Record<string, CanonicalBookOverride> = {};
    for (const [slug, entry] of Object.entries(rawOverrides)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      bookOverrides[slug] = entry as CanonicalBookOverride;
    }

    return {
      featuredBookSlugs: Array.isArray(resolvedData.featured_book_slugs)
        ? resolvedData.featured_book_slugs.filter((slug: unknown): slug is string => typeof slug === 'string')
        : [],
      upcomingBooks: upcomingBooks.filter((book: unknown) => isUpcomingBookRecord(book)).map((book) => ({
        ...book,
        isPublished: book.isPublished !== false,
      })),
      bookChapters,
      bookOverrides,
    };
  } catch {
    return EMPTY_BOOK_CATALOG_SETTINGS;
  }
}

function isBookChapterAudio(value: unknown): value is BookChapterAudio {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string'
    && typeof item.number === 'number'
    && Boolean(item.title && typeof item.title === 'object')
    && typeof (item.title as Record<string, unknown>).es === 'string'
    && typeof (item.title as Record<string, unknown>).en === 'string';
}

function isUpcomingBookRecord(value: unknown): value is BookCatalogSettings['upcomingBooks'][number] {
  if (!value || typeof value !== 'object') return false;
  const book = value as Record<string, unknown>;
  const localized = (field: unknown) => Boolean(field && typeof field === 'object'
    && typeof (field as Record<string, unknown>).es === 'string'
    && typeof (field as Record<string, unknown>).en === 'string');
  const optionalLocalized = (field: unknown) => field === undefined || localized(field);
  return typeof book.id === 'string' && typeof book.slug === 'string'
    && localized(book.title) && localized(book.description)
    && optionalLocalized(book.subtitle)
    && optionalLocalized(book.theme)
    && optionalLocalized(book.badge)
    && (book.publicationDate === undefined || typeof book.publicationDate === 'string')
    && (book.coverImageUrl === undefined || typeof book.coverImageUrl === 'string')
    && (book.coverImagePath === undefined || typeof book.coverImagePath === 'string')
    && (book.ageRange === undefined || typeof book.ageRange === 'string')
    && (book.pageCount === undefined || typeof book.pageCount === 'number')
    && (book.externalUrl === undefined || typeof book.externalUrl === 'string')
    && (book.author === undefined || typeof book.author === 'string')
    && (book.isPublished === undefined || typeof book.isPublished === 'boolean');
}

export function addManagedUpcomingBooks(books: Book[], settings: BookCatalogSettings): Book[] {
  return mergeBookCatalog(books, settings);
}
