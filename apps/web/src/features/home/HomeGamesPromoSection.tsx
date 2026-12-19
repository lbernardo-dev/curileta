'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@curileta/i18n';
import { ArrowRight, GameController, Star } from '@phosphor-icons/react';
import { Reveal } from './Reveal';

export function HomeGamesPromoSection({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';

  return (
    <section
      id="juegos-curileta"
      aria-label={isEn ? 'Curileta Educational Games' : 'Juegos Educativos de Curileta'}
      className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 rounded-3xl border border-white/12 bg-[#14241c] p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <Reveal className="space-y-5">
          <span className="landing-eyebrow">
            <GameController size={14} weight="fill" aria-hidden="true" />
            {isEn ? 'Interactive playground with Pompón' : 'Zona de juegos con Pompón'}
          </span>

          <h2
            className="max-w-[680px] font-display text-3xl font-semibold leading-[1.08] tracking-tight text-[var(--landing-ink)] sm:text-4xl lg:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            {isEn
              ? 'Play, explore and learn alongside Pompón'
              : 'Juega, explora y aprende de la mano de Pompón'}
          </h2>

          <p
            className="max-w-[680px] text-base leading-7 text-[var(--landing-ink-muted)] sm:text-lg"
            style={{ textWrap: 'pretty' }}
          >
            {isEn
              ? 'Twelve educational games designed for young explorers: forest mazes, magic tracing, music, memory, numbers and world adventures with zero ads.'
              : 'Doce juegos educativos diseñados para pequeños exploradores: laberintos del bosque, trazos mágicos, música, memoria, números y viajes por el mundo sin anuncios.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={`/${locale}/juegos`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--landing-accent)] px-6 py-3 text-base font-semibold text-[#14231c] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:bg-[var(--landing-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14241c] active:scale-[0.98]"
            >
              <GameController size={18} weight="fill" aria-hidden="true" />
              <span>{isEn ? 'Explore all games' : 'Entrar a los juegos'}</span>
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>

            <span className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-[#0f1d16] px-4 text-sm font-semibold text-amber-200">
              <Star size={16} weight="fill" className="text-amber-300" aria-hidden="true" />
              <span>{isEn ? '12 games · 3 difficulty levels' : '12 juegos · 3 niveles de dificultad'}</span>
            </span>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-2xl border border-amber-300/25 bg-[#0c1a13] shadow-2xl">
            <Image
              src="/images/games/pompon-games-promo.png"
              alt={
                isEn
                  ? 'Pompón the explorer bunny surrounded by puzzle pieces, golden stars and a compass'
                  : 'El conejo explorador Pompón rodeado de piezas de puzle, estrellas doradas y una brújula'
              }
              fill
              sizes="(max-width: 1024px) 100vw, 480px"
              className="object-cover"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
