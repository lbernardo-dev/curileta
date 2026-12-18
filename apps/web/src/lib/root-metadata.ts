import type { Metadata } from 'next';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com';
const siteUrl = rawSiteUrl.replace(/\/$/, '');
const defaultOgImage = `${siteUrl}/images/hero/curileta-og-1200x630.jpg`;

const descriptions = {
  es: 'Web oficial de Curileta: serie animada infantil original en español y libros de aventuras para familias. Descubre episodios, canciones, dibujos y viajes por el mundo.',
  en: 'Official website of Curileta: original Spanish animated series and world adventure books for families. Discover episodes, songs, drawings and trips around the world.',
} as const;

const defaults = {
  es: {
    template: '%s | Las Aventuras de Curileta',
    default: 'Curileta — Serie Animada en Español y Libros Infantiles',
    absoluteDefault: 'Curileta — Serie Animada en Español y Libros Infantiles | Web Oficial',
  },
  en: {
    template: '%s | Curileta Adventures',
    default: 'Curileta — Animated Series & Children’s Books',
    absoluteDefault: 'Curileta — Animated Series & Children’s Books',
  },
} as const;

export function buildRootMetadata(locale: 'es' | 'en' = 'es'): Metadata {
  const copy = defaults[locale];
  const description = descriptions[locale];

  return {
    title: {
      template: copy.template,
      default: copy.default,
    },
    description,
    creator: 'RomeroDev Studio',
    metadataBase: new URL(siteUrl),
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'Cu5faG3Y2BzA9_A90RDYtacYHvRagDprQaOzKSTY8Kg',
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
        { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
        { url: '/favicon.svg', type: 'image/svg+xml' },
      ],
      apple: [
        { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    },
    manifest: '/site.webmanifest',
    openGraph: {
      type: 'website',
      siteName: locale === 'en' ? 'Curileta Adventures' : 'Las Aventuras de Curileta',
      title: copy.absoluteDefault,
      description,
      url: siteUrl,
      locale: locale === 'en' ? 'en_US' : 'es_ES',
      images: [
        {
          url: defaultOgImage,
          width: 1200,
          height: 630,
          alt: locale === 'en' ? 'Curileta Adventures' : 'Las Aventuras de Curileta',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.absoluteDefault,
      description,
      images: [defaultOgImage],
    },
  };
}
