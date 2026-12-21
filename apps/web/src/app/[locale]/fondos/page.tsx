import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Locale, isValidLocale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { WallpapersScene } from '@/features/wallpapers/WallpapersScene';
import { cmsProvider } from '@/lib/cms';
import { Image as ImageIcon, Sparkles } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/fondos',
    titleEs: 'Fondos de pantalla gratuitos de Curileta',
    titleEn: 'Free Curileta wallpapers',
    descriptionEs: 'Descarga fondos de Curileta para móvil y ordenador, con personajes y destinos del libro.',
    descriptionEn: 'Download Curileta wallpapers for mobile and desktop, featuring characters and places from the book.',
  });
}

export default async function FondosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;

  if (!isValidLocale(locale)) {
    notFound();
  }
  const nonce = (await headers()).get('x-nonce') || undefined;

  const wallpapers = await cmsProvider.getWallpapers(locale);
  const isEn = locale === 'en';
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Wallpapers' : 'Fondos', url: `${SITE_URL}/${locale}/fondos` },
  ]);
  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Free Curileta wallpapers' : 'Fondos de pantalla gratuitos de Curileta',
    description: isEn
      ? 'Download Curileta wallpapers for mobile and desktop, featuring characters and places from the book.'
      : 'Descarga fondos de Curileta para móvil y ordenador, con personajes y destinos del libro.',
    url: `${SITE_URL}/${locale}/fondos`,
    items: wallpapers.slice(0, 24).map((wp) => {
      const img = wp.fullImageUrl || wp.thumbnail;
      return {
        name: wp.title[locale] || wp.title.es,
        url: `${SITE_URL}/${locale}/fondos`,
        image: img ? (img.startsWith('http') ? img : `${SITE_URL}${img}`) : undefined,
      };
    }),
  });

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen transition-colors duration-300">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      <div className="pt-page px-4">
        <InteriorPageHero
          icon={<ImageIcon className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Free screen art' : 'Ilustraciones para tus pantallas'}
          eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
          title={isEn ? 'Curileta' : 'Fondos de'}
          accentTitle={isEn ? 'wallpapers.' : 'Curileta.'}
          description={isEn
            ? 'Bring Curileta’s adventures to your phone, tablet or computer.'
            : 'Lleva las aventuras de Curileta a tu móvil, tableta u ordenador.'}
          className="mb-6 sm:mb-8"
        />
      </div>

      <WallpapersScene locale={locale as Locale} wallpapers={wallpapers} hideHeader={true} />
    </div>
  );
}
