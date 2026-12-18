import type { Metadata } from 'next';
import { Locale, isValidLocale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { DestinationDirectory } from '@/features/destinations/DestinationDirectory';
import { getPublicDestinations } from '@/lib/destinations.server';
import { buildPageMetadata } from '@/lib/seo-metadata';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/destinos',
    titleEs: 'Destinos del viaje de Curileta',
    titleEn: 'Places in Curileta’s Journey',
    descriptionEs: 'Explora todas las paradas de Curileta por los cinco continentes con fotos, coordenadas y capítulos.',
    descriptionEn: 'Browse every stop on Curileta’s journey across the five continents with photos, coordinates, and episodes.',
  });
}

export default async function DestinationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const locations = await getPublicDestinations(locale as Locale);
  return <DestinationDirectory locale={locale as Locale} locations={locations} />;
}
