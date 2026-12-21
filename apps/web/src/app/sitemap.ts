import { MetadataRoute } from 'next';
import { locales } from '@curileta/i18n';
import { cmsProvider } from '@/lib/cms';
import { getAuthorPages } from '@/lib/author-pages.server';
import { getPublicDestinations } from '@/lib/destinations.server';
import { LEARNING_TOPICS } from '@/features/learning/learningTopics';

// Keep the sitemap current at runtime, even when a backend is unavailable during build.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com').replace(/\/$/, '');
  const routes: MetadataRoute.Sitemap = [];

  const staticPaths = [
    '',
    '/curileta',
    '/personajes',
    '/libros',
    '/autora',
    '/galeria',
    '/destinos',
    '/videos',
    '/juegos',
    '/canciones',
    '/aprender',
    '/descargables',
    '/fondos',
    '/mundo',
    '/novedades',
    '/eventos',
    '/colaboraciones',
    '/prensa',
    '/boletin',
    '/contacto',
    '/privacidad',
    '/cookies',
    '/legal',
    '/accesibilidad',
  ];

  // CMS records do not expose reliable modification timestamps, so omit lastModified.
  // Rutas estáticas para cada idioma con hreflang
  for (const path of staticPaths) {
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}${path}`,
        changeFrequency: path === '' ? 'daily' : 'weekly',
        priority: path === '' ? 1.0 : 0.8,
        alternates: {
          languages: {
            es: `${baseUrl}/es${path}`,
            en: `${baseUrl}/en${path}`,
            'x-default': `${baseUrl}/es${path}`,
          },
        },
      });
    }
  }

  const gamePaths = [
    'labyrinth',
    'tracing',
    'words',
    'colors-numbers',
    'geography',
    'arcade',
    'memory',
    'music',
    'pattern',
    'shadows',
    'catch',
    'math-visual',
  ];
  for (const gameKey of gamePaths) {
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/juegos/${gameKey}`,
        changeFrequency: 'weekly',
        priority: 0.7,
        images: [`${baseUrl}/images/games/${gameKey}.jpg`],
        alternates: {
          languages: {
            es: `${baseUrl}/es/juegos/${gameKey}`,
            en: `${baseUrl}/en/juegos/${gameKey}`,
            'x-default': `${baseUrl}/es/juegos/${gameKey}`,
          },
        },
      });
    }
  }

  // Rutas dinámicas de personajes
  const characters = await cmsProvider.getCharacters('es').catch(() => []);
  for (const char of characters) {
    const charImage = char.mainImage?.url
      ? (char.mainImage.url.startsWith('http') ? char.mainImage.url : `${baseUrl}${char.mainImage.url}`)
      : undefined;
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/personajes/${char.slug}`,
        changeFrequency: 'monthly',
        priority: 0.7,
        ...(charImage ? { images: [charImage] } : {}),
        alternates: {
          languages: {
            es: `${baseUrl}/es/personajes/${char.slug}`,
            en: `${baseUrl}/en/personajes/${char.slug}`,
            'x-default': `${baseUrl}/es/personajes/${char.slug}`,
          },
        },
      });
    }
  }

  // Rutas dinámicas de libros
  const books = await cmsProvider.getBooks('es').catch(() => []);
  for (const book of books) {
    const bookImage = book.coverImage?.url
      ? (book.coverImage.url.startsWith('http') ? book.coverImage.url : `${baseUrl}${book.coverImage.url}`)
      : undefined;
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/libros/${book.slug}`,
        changeFrequency: 'monthly',
        priority: 0.9,
        ...(bookImage ? { images: [bookImage] } : {}),
        alternates: {
          languages: {
            es: `${baseUrl}/es/libros/${book.slug}`,
            en: `${baseUrl}/en/libros/${book.slug}`,
            'x-default': `${baseUrl}/es/libros/${book.slug}`,
          },
        },
      });
    }
  }

  const authors = await getAuthorPages().catch(() => []);
  for (const author of authors) {
    const authorImage = author.portrait_url
      ? (author.portrait_url.startsWith('http') ? author.portrait_url : `${baseUrl}${author.portrait_url}`)
      : undefined;
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/autora/${author.slug}`,
        changeFrequency: 'monthly',
        priority: 0.6,
        ...(authorImage ? { images: [authorImage] } : {}),
        alternates: {
          languages: {
            es: `${baseUrl}/es/autora/${author.slug}`,
            en: `${baseUrl}/en/autora/${author.slug}`,
            'x-default': `${baseUrl}/es/autora/${author.slug}`,
          },
        },
      });
    }
  }

  const destinations = await getPublicDestinations('es').catch(() => []);
  for (const destination of destinations) {
    const destImage = destination.heroImage?.url
      ? (destination.heroImage.url.startsWith('http') ? destination.heroImage.url : `${baseUrl}${destination.heroImage.url}`)
      : undefined;
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/destinos/${destination.slug}`,
        changeFrequency: 'monthly',
        priority: 0.7,
        ...(destImage ? { images: [destImage] } : {}),
        alternates: {
          languages: {
            es: `${baseUrl}/es/destinos/${destination.slug}`,
            en: `${baseUrl}/en/destinos/${destination.slug}`,
            'x-default': `${baseUrl}/es/destinos/${destination.slug}`,
          },
        },
      });
    }
  }

  for (const topic of LEARNING_TOPICS) {
    for (const locale of locales) {
      routes.push({
        url: `${baseUrl}/${locale}/aprender/${topic.slug}`,
        changeFrequency: 'weekly',
        priority: 0.85,
        images: [`${baseUrl}${topic.image}`],
        alternates: {
          languages: {
            es: `${baseUrl}/es/aprender/${topic.slug}`,
            en: `${baseUrl}/en/aprender/${topic.slug}`,
            'x-default': `${baseUrl}/es/aprender/${topic.slug}`,
          },
        },
      });
    }
  }

  return routes;
}
