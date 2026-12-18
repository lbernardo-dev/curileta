import type { Metadata } from 'next';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { listPublicDownloadables } from '@/lib/downloadables.server';
import { DownloadablesCatalog } from '@/features/downloadables/DownloadablesCatalog';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { Download } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/descargables',
    titleEs: 'Descargables gratuitos para familias',
    titleEn: 'Free Family Downloadables & Printables',
    descriptionEs: 'Láminas para colorear, máscaras, cartas de Papá Noel y Reyes, sobres y fondos de pantalla gratis de Curileta. Sin registro.',
    descriptionEn: 'Free Curileta coloring sheets, masks, Santa and Three Kings letters, envelopes, and wallpapers. No registration required.',
  });
}

export default async function DescargablesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const items = await listPublicDownloadables({ locale });
  const isEn = locale === 'en';

  return (
    <div className="min-h-screen bg-[#f7f8f3] text-slate-900 dark:bg-[#0c1d17] dark:text-white">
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
