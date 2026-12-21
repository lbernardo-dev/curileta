import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Locale, isValidLocale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { DestinationDirectory } from '@/features/destinations/DestinationDirectory';
import { getPublicDestinations } from '@/lib/destinations.server';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/destinos',
    titleEs: 'Países y destinos para niños: geografía y viajes por el mundo',
    titleEn: 'Countries and destinations for kids: world geography and travel',
    descriptionEs: 'Explora países de los cinco continentes con curiosidades infantiles, mapas, coordenadas y aventuras de viajes para niños de 3 a 9 años.',
    descriptionEn: 'Explore countries across the five continents with kid friendly facts, maps, coordinates and travel adventures for ages 3 to 9.',
  });
}

export default async function DestinationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const locations = await getPublicDestinations(locale as Locale);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Destinations' : 'Destinos', url: `${SITE_URL}/${locale}/destinos` },
  ]);
  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Places in Curileta’s Journey' : 'Destinos del viaje de Curileta',
    description: isEn
      ? 'Explore every stop on Curileta’s illustrated journey across the five continents.'
      : 'Explora todas las paradas del viaje ilustrado de Curileta por los cinco continentes.',
    url: `${SITE_URL}/${locale}/destinos`,
    items: locations.map((loc) => ({
      name: `${loc.name[locale] || loc.name.es} (${loc.country[locale] || loc.country.es})`,
      url: `${SITE_URL}/${locale}/destinos/${loc.slug}`,
      description: loc.description[locale] || loc.description.es,
      image: loc.heroImage.url
        ? (loc.heroImage.url.startsWith('http') ? loc.heroImage.url : `${SITE_URL}${loc.heroImage.url}`)
        : undefined,
    })),
  });
  return (
    <>
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      <DestinationDirectory locale={locale as Locale} locations={locations} />
    </>
  );
}
