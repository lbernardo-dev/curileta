'use client';

import React from 'react';
import Link from 'next/link';
import type { Locale } from '@curileta/i18n';
import { ArrowRight, BookOpenText, EnvelopeSimple, HouseLine } from '@phosphor-icons/react';
import { Reveal } from './Reveal';

export const ClosingScene: React.FC<{ locale: Locale }> = ({ locale }) => {
  const isEn = locale === 'en';

  return (
    <section
      id="cierre-expedicion"
      className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-24 text-center sm:px-8 sm:py-32 lg:px-12"
    >
      <div aria-hidden="true" className="landing-horizon" />
      <div aria-hidden="true" className="landing-ambient bottom-0 left-1/2 h-80 w-80 -translate-x-1/2 translate-y-1/3" />
      <div aria-hidden="true" className="landing-grain" />

      <div className="relative z-10 mx-auto max-w-4xl">
        <Reveal>
          <span className="landing-eyebrow">
            <HouseLine size={14} weight="bold" aria-hidden="true" />
            {isEn ? 'The road back home' : 'El camino de regreso a casa'}
          </span>

          <h2 className="mx-auto mt-6 max-w-[680px] font-display text-4xl font-semibold leading-[1.05] tracking-tight text-[var(--landing-ink)] sm:text-5xl lg:text-6xl" style={{ textWrap: 'balance' }}>
            {isEn ? 'The greatest treasure is finding your way home.' : 'El mayor tesoro es volver a casa.'}
          </h2>

          <p className="mx-auto mt-6 max-w-[680px] text-base leading-7 text-[var(--landing-ink-muted)] sm:text-lg" style={{ textWrap: 'pretty' }}>
            {isEn
              ? 'After crossing the world, Curileta discovers that the place she missed most was home, beside her friend Pompón.'
              : 'Después de recorrer el mundo, Curileta descubre que el lugar que más echaba de menos era su hogar, junto a Pompón.'}
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/${locale}/videos`}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--landing-accent)] px-6 py-3 text-base font-semibold text-[#14231c] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:bg-[var(--landing-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--landing-canvas)] active:translate-y-0 active:scale-[0.98]"
          >
            <span>{isEn ? 'Watch episodes' : 'Ver episodios'}</span>
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/libros/las-aventuras-de-curileta`}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-[var(--landing-surface)] px-6 py-3 text-base font-semibold text-[var(--landing-ink)] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-[var(--landing-accent)]/50 hover:bg-[var(--landing-surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] active:scale-[0.98]"
          >
            <BookOpenText size={18} weight="duotone" aria-hidden="true" />
            <span>{isEn ? 'The book' : 'El libro'}</span>
          </Link>
        </Reveal>

        <Reveal delay={200} className="mt-14 flex justify-center">
          <div className="relative w-full max-w-xs [perspective:900px]" aria-hidden="true">
            <div className="relative rounded-xl border border-[#d9cfb8] bg-[#f7f2e7] p-5 text-left shadow-[0_28px_60px_rgba(0,0,0,0.45)] [transform:rotateX(8deg)_rotateZ(-3deg)] motion-reduce:[transform:none]">
              <div className="flex items-center justify-between border-b border-[#d9cfb8] pb-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#5c4a2a]">
                  {isEn ? 'Final letter' : 'Carta final'}
                </span>
                <EnvelopeSimple size={18} weight="duotone" className="text-[#9a6b1f]" />
              </div>
              <p className="mt-3 font-display text-lg font-semibold leading-snug text-[#14231c]">
                {isEn ? 'Pompón, I am coming home.' : 'Pompón, ya vuelvo a casa.'}
              </p>
              <p className="mt-1 text-sm text-[#4b5b52]">
                {isEn ? 'The forest is waiting under the great tree.' : 'El bosque espera bajo el gran árbol.'}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
