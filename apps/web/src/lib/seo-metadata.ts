import type { Metadata } from 'next';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com';
const siteUrl = rawSiteUrl.replace(/\/$/, '');
const defaultOgImage = `${siteUrl}/images/hero/curileta-world-expedition-clean-v1.jpg`;

export function buildPageMetadata(input: {
  locale: string;
  path: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  imageUrl?: string;
  noIndex?: boolean;
}): Metadata {
  const isEn = input.locale === 'en';
  const normalizedPath = input.path === '/' ? '' : input.path;
  const title = isEn ? input.titleEn : input.titleEs;
  const description = isEn ? input.descriptionEn : input.descriptionEs;
  const canonical = `${siteUrl}/${input.locale}${normalizedPath}`;
  const ogImage = input.imageUrl
    ? (input.imageUrl.startsWith('http') ? input.imageUrl : `${siteUrl}${input.imageUrl}`)
    : defaultOgImage;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        es: `${siteUrl}/es${normalizedPath}`,
        en: `${siteUrl}/en${normalizedPath}`,
        'x-default': `${siteUrl}/es${normalizedPath}`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      locale: isEn ? 'en_US' : 'es_ES',
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
