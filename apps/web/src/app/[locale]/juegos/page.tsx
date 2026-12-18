import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale, type Locale } from '@curileta/i18n';
import { Gamepad2, Sparkles } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';
import { GamesHub } from '@/features/games/GamesHub';
import { buildPageMetadata } from '@/lib/seo-metadata';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/juegos',
    titleEs: 'Zona de Juegos de Curileta',
    titleEn: 'Curileta Kids Games Zone',
    descriptionEs: 'Laberintos, trazos de letras, armar palabras y oraciones, colores, números, geografía y vuelo arcade sin registro.',
    descriptionEn: 'Mazes, letter tracing, word and sentence building, colors, numbers, geography, and arcade flight without registration.',
  });
}

export default async function GamesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const isEn = locale === 'en';

  return (
    <div className="min-h-screen bg-[#0c1d17] px-5 pb-24 pt-page text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <InteriorPageHero
          icon={<Gamepad2 className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          eyebrow={isEn ? 'Play & learn without registration' : 'Juega y aprende sin registro'}
          eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
          title={isEn ? 'Curileta’s' : 'Zona de juegos'}
          accentTitle={isEn ? 'adventure games.' : 'de Curileta.'}
          description={isEn
            ? 'Progress level by level through mazes, letter tracing, word & sentence puzzles, colors, numbers, geography and arcade flight.'
            : 'Avanza nivel a nivel con laberintos, trazos de letras, armar palabras y oraciones, colores, números, geografía y vuelo arcade.'}
        />

        <GamesHub locale={locale as Locale} />
      </div>
    </div>
  );
}
