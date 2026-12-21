import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { generateBreadcrumbSchema, generateCollectionPageSchema } from '@curileta/seo';
import { listPublicDownloadables } from '@/lib/downloadables.server';
import { DownloadablesCatalog } from '@/features/downloadables/DownloadablesCatalog';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';
import { Download } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/descargables',
    titleEs: 'Láminas para colorear, máscaras y actividades imprimibles gratis',
    titleEn: 'Free printable coloring sheets, masks and kids activities',
    descriptionEs: 'Descarga gratis láminas para colorear, máscaras recortables, cartas de Navidad y actividades infantiles para familias y aulas. Sin registro ni correo.',
    descriptionEn: 'Download free coloring sheets, cut out masks, seasonal letters and printable activities for families and classrooms. No signup or email required.',
  });
}

export default async function DescargablesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const nonce = (await headers()).get('x-nonce') || undefined;

  const items = await listPublicDownloadables({ locale });
  const isEn = locale === 'en';
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Downloadables' : 'Descargables', url: `${SITE_URL}/${locale}/descargables` },
  ]);
  const collectionSchema = generateCollectionPageSchema({
    name: isEn ? 'Free Family Downloadables & Printables' : 'Descargables gratuitos para familias',
    description: isEn
      ? 'Free Curileta coloring sheets, masks, Santa and Three Kings letters, envelopes, and wallpapers. No registration required.'
      : 'Láminas para colorear, máscaras, cartas de Papá Noel y Reyes, sobres y fondos de pantalla gratis de Curileta. Sin registro.',
    url: `${SITE_URL}/${locale}/descargables`,
    items: items.slice(0, 24).map((item) => ({
      name: item.title[locale] || item.title.es,
      url: `${SITE_URL}/${locale}/descargables`,
      description: item.description[locale] || item.description.es,
    })),
  });

  return (
    <div className="min-h-screen bg-[#f7f8f3] text-slate-900 dark:bg-[#0c1d17] dark:text-white">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(collectionSchema) }} />
      <section className="mx-auto max-w-7xl px-5 pb-24 pt-page sm:px-8 lg:px-12">
        <InteriorPageHero
          icon={<Download className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Family & Classroom Resources' : 'Recursos para familias y aulas'}
          eyebrowIcon={<Download className="h-3.5 w-3.5" />}
          title={isEn ? 'Free Curileta' : 'Descargables gratuitos'}
          accentTitle={isEn ? 'downloadables.' : 'de Curileta.'}
          description={isEn
            ? 'Direct download with zero registration and zero personal data required.'
            : 'Descarga directa sin registro y sin recoger ningún dato personal.'}
          className="mb-10 sm:mb-12"
        />

        <DownloadablesCatalog locale={locale as Locale} initialItems={items} />
      </section>
    </div>
  );
}
