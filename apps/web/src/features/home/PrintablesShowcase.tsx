import Image from 'next/image';
import Link from 'next/link';
import { DownloadSimple, PaintBrush } from '@phosphor-icons/react/dist/ssr';
import type { Locale } from '@curileta/i18n';

export function PrintablesShowcase({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';

  return (
    <section
      id="descargables-home"
      aria-labelledby="printables-showcase-title"
      className="bg-[#FAF5E9] px-5 pb-20 pt-4 text-[#182920] sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="printables-showcase-title"
              className="font-display text-3xl font-semibold tracking-tight text-[#182920] sm:text-4xl"
            >
              {isEn ? 'Free Printables to Enjoy at Home' : 'Descargas Gratis para Imprimir'}
            </h2>
            <p className="mt-1.5 text-sm text-[#4A5B50]">
              {isEn
                ? 'Zero registration and zero personal data collected.'
                : 'Descarga directa sin registro y sin recoger datos de menores.'}
            </p>
          </div>
          <Link
            href={`/${locale}/descargables`}
            className="text-sm font-semibold text-[#1B5E3A] hover:underline"
          >
            {isEn ? 'Open full library →' : 'Abrir biblioteca completa →'}
          </Link>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {/* Card 1: Mint Green - Masks */}
          <Link
            href={`/${locale}/descargables?kind=mask`}
            className="group flex items-center gap-5 rounded-3xl border border-[#C6E2CA] bg-[#E5F4E7] p-5 shadow-sm transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-lg sm:p-6"
          >
            <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-2xl bg-white/90 p-2 shadow-sm">
              <Image
                src="/images/events/masks/curileta-mask-v1.webp"
                alt={isEn ? 'Printable Curileta mask' : 'Máscara de Curileta para recortar'}
                fill
                sizes="112px"
                className="object-contain p-1 transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl font-bold text-[#143521]">
                {isEn ? 'Cut-out Character Masks' : 'Máscaras para Recortar'}
              </h3>
              <p className="mt-1 text-xs text-[#2D553D] sm:text-sm">
                {isEn ? 'Curileta & Pompón ready to print in A4.' : 'Curileta y Pompón listas para imprimir en casa.'}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#143521] shadow-sm">
                <DownloadSimple size={14} weight="bold" />
                <span>{isEn ? 'Download free' : 'Descargar gratis'}</span>
              </span>
            </div>
          </Link>

          {/* Card 2: Warm Peach - Coloring & Santa/Reyes Letters */}
          <Link
            href={`/${locale}/descargables`}
            className="group flex items-center gap-5 rounded-3xl border border-[#F0D3B2] bg-[#FCEBD6] p-5 shadow-sm transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-lg sm:p-6"
          >
            <div className="flex h-24 w-28 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/90 p-2 text-[#B85B1C] shadow-sm">
              <PaintBrush size={34} weight="duotone" className="transition-transform duration-500 group-hover:scale-110" />
              <span className="mt-1 text-[11px] font-bold">PDF · 4K</span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl font-bold text-[#4A250B]">
                {isEn ? 'Coloring Sheets & Letters' : 'Dibujos, Cartas y Fondos'}
              </h3>
              <p className="mt-1 text-xs text-[#703D1A] sm:text-sm">
                {isEn ? 'Santa & Three Kings letters, envelopes, and wallpapers.' : 'Cartas de Papá Noel y Reyes, sobres y fondos.'}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4A250B] shadow-sm">
                <DownloadSimple size={14} weight="bold" />
                <span>{isEn ? 'Download free' : 'Descargar gratis'}</span>
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
