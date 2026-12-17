import type { Metadata } from 'next';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { notFound } from 'next/navigation';
import { listPublicDownloadables } from '@/lib/downloadables.server';
import { DownloadablesCatalog } from '@/features/downloadables/DownloadablesCatalog';
import { buildPageMetadata } from '@/lib/seo-metadata';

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
      <section className="mx-auto max-w-7xl px-5 pb-24 pt-36 sm:px-8 sm:pt-44 lg:px-12">
        <header className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
            {isEn ? 'Family & Classroom Resources' : 'Recursos para familias y aulas'}
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            {isEn ? 'Free Curileta downloadables' : 'Descargables gratuitos de Curileta'}
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-700 dark:text-slate-200">
            {isEn
              ? 'Direct download with zero registration and zero personal data required.'
              : 'Descarga directa sin registro y sin recoger ningún dato personal.'}
          </p>
        </header>

        <DownloadablesCatalog locale={locale as Locale} initialItems={items} />
      </section>
    </div>
  );
}
