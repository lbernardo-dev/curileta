'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Compass, FilmStrip, BookOpenText, DownloadSimple, Sparkle, ArrowsClockwise } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';

const WORLD_FACTS: Array<{ es: string; en: string; placeEs: string; placeEn: string }> = [
  {
    placeEs: 'México · Teotihuacán',
    placeEn: 'Mexico · Teotihuacan',
    es: '¿Sabías que la Pirámide del Sol tiene más de 240 escalones y mira hacia donde se pone el sol?',
    en: 'Did you know the Pyramid of the Sun has over 240 steps and faces the setting sun?',
  },
  {
    placeEs: 'Islandia · Auroras',
    placeEn: 'Iceland · Northern Lights',
    es: 'En invierno, el cielo de Islandia baila con luces verdes y violetas llamadas auroras boreales.',
    en: 'In winter, Iceland’s sky dances with green and violet ribbons called the northern lights.',
  },
  {
    placeEs: 'Japón · Shinkansen',
    placeEn: 'Japan · Shinkansen',
    es: 'El tren bala japonés viaja tan rápido como un viento suave y siempre llega puntual al segundo.',
    en: 'Japan’s bullet train glides as smoothly as a breeze and arrives right on time.',
  },
  {
    placeEs: 'Australia · Arrecife',
    placeEn: 'Australia · Coral Reef',
    es: 'La Gran Barrera de Coral es tan grande que los astronautas pueden verla desde el espacio.',
    en: 'The Great Barrier Reef is so vast that astronauts can spot it from space.',
  },
];

export function CuriletaExplorerGuide({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const [factIndex, setFactIndex] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const fact = WORLD_FACTS[factIndex];

  return (
    <section
      aria-label={isEn ? 'Explore with Curileta' : 'Explora con Curileta'}
      className="landing-section border-t border-white/10 px-5 py-12 text-[var(--landing-ink)] sm:px-8 lg:px-12"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-6 rounded-3xl border border-emerald-400/20 bg-[var(--landing-surface)] p-6 shadow-2xl sm:p-8 md:grid-cols-[auto_1fr]">
        <button
          type="button"
          onClick={() => setFactIndex((i) => (i + 1) % WORLD_FACTS.length)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setTilt({
              rx: ((e.clientY - r.top) / r.height - 0.5) * -12,
              ry: ((e.clientX - r.left) / r.width - 0.5) * 12,
            });
          }}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{ transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
          aria-label={isEn ? 'Ask Curileta for another world fact' : 'Pedir otro dato del mundo a Curileta'}
          className="group relative mx-auto h-36 w-36 shrink-0 overflow-hidden rounded-3xl border-2 border-emerald-400/40 bg-[#10241c] shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-amber-300/70 sm:h-44 sm:w-44"
        >
          <Image
            src="/images/characters/curileta-main.webp"
            alt="Curileta"
            fill
            sizes="176px"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
          />
          <span className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-md">
            <ArrowsClockwise size={16} weight="bold" />
          </span>
        </button>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <Sparkle size={14} weight="fill" className="text-amber-300" />
              <span>{isEn ? fact.placeEn : fact.placeEs}</span>
            </span>
            <button
              type="button"
              onClick={() => setFactIndex((i) => (i + 1) % WORLD_FACTS.length)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 transition-colors hover:text-amber-200"
            >
              <ArrowsClockwise size={14} weight="bold" />
              <span>{isEn ? 'Another curiosity' : 'Otra curiosidad'}</span>
            </button>
          </div>

          <p className="font-display text-xl font-semibold leading-snug text-white sm:text-2xl">
            “{isEn ? fact.en : fact.es}”
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href="#videos-destacados"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <FilmStrip size={15} weight="duotone" className="text-rose-400" />
              <span>{isEn ? 'Videos' : 'Vídeos'}</span>
            </a>
            <a
              href="#mundo-3d"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Compass size={15} weight="duotone" className="text-emerald-300" />
              <span>{isEn ? '3D Globe' : 'Globo 3D'}</span>
            </a>
            <a
              href="#libros"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <BookOpenText size={15} weight="duotone" className="text-amber-300" />
              <span>{isEn ? 'The Book' : 'El Libro'}</span>
            </a>
            <Link
              href={`/${locale}/descargables`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-600/90 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <DownloadSimple size={15} weight="bold" />
              <span>{isEn ? 'Free Printables' : 'Descargables'}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
