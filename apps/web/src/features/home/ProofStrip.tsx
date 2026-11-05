'use client';

import React from 'react';
import Link from 'next/link';
import type { Locale } from '@curileta/i18n';
import { ArrowUpRight, BookOpenText, GlobeHemisphereWest, PlayCircle } from '@phosphor-icons/react';
import { Reveal } from './Reveal';

interface ProofStripProps {
  locale: Locale;
  booksCount: number;
  charactersCount: number;
  lettersCount: number;
}

export function ProofStrip({ locale, booksCount, charactersCount, lettersCount }: ProofStripProps) {
  const isEn = locale === 'en';

  const pillars = [
    {
      href: `/${locale}/videos`,
      icon: PlayCircle,
      title: isEn ? 'Watch an episode' : 'Ver un episodio',
      body: isEn
        ? 'The animated series that turns geography into an adventure, free on the official channel.'
        : 'La serie animada que convierte la geografía en una aventura, gratis en el canal oficial.',
      action: isEn ? 'Go to episodes' : 'Ir a los episodios',
    },
    {
      href: `/${locale}/libros`,
      icon: BookOpenText,
      title: isEn ? 'Read the book' : 'Leer el libro',
      body: isEn
        ? 'Illustrated hardcover adventures to read together, page by page, at home.'
        : 'Aventuras ilustradas en tapa dura para leer en familia, página a página, en casa.',
      action: isEn ? 'Browse the books' : 'Ver los libros',
    },
    {
      href: `/${locale}/mundo`,
      icon: GlobeHemisphereWest,
      title: isEn ? 'Explore the world' : 'Explorar el mundo',
      body: isEn
        ? 'A real atlas with twelve stops, monuments and the route Curileta follows around the planet.'
        : 'Un atlas real con doce paradas, monumentos y la ruta que Curileta recorre por el planeta.',
      action: isEn ? 'Open the atlas' : 'Abrir el atlas',
    },
  ];

  const facts = [
    isEn ? 'Original Spanish production' : 'Producción original española',
    isEn ? 'Five continents' : 'Cinco continentes',
    isEn ? `${charactersCount} explorers` : `${charactersCount} exploradores`,
    isEn ? `${booksCount} published books` : `${booksCount} libros publicados`,
  ];

  return (
    <section id="prueba-expedicion" className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
      <div aria-hidden="true" className="landing-ambient left-[8%] top-0 h-64 w-64" />
      <div className="relative z-10 mx-auto max-w-7xl">
        <Reveal className="max-w-3xl">
          <span className="landing-eyebrow">
            <GlobeHemisphereWest size={14} weight="bold" aria-hidden="true" />
            {isEn ? 'One series, one book, one world' : 'Una serie, un libro, un mundo'}
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--landing-ink)] sm:text-4xl lg:text-5xl" style={{ textWrap: 'balance' }}>
            {isEn ? 'Three ways to begin the expedition.' : 'Tres formas de empezar la expedición.'}
          </h2>
          <p className="mt-4 max-w-[680px] text-base leading-7 text-[var(--landing-ink-muted)] sm:text-lg" style={{ textWrap: 'pretty' }}>
            {isEn
              ? 'Curileta is a Spanish animated series, an illustrated book collection and a map of real places to discover as a family.'
              : 'Curileta es una serie animada española, una colección de libros ilustrados y un mapa de lugares reales para descubrir en familia.'}
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {pillars.map((pillar, index) => (
            <Reveal key={pillar.href} delay={index * 70} className="h-full">
              <Link
                href={pillar.href}
                className="group flex h-full flex-col rounded-2xl border border-white/10 bg-[var(--landing-surface)] p-6 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-[var(--landing-accent)]/40 hover:bg-[var(--landing-surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] active:translate-y-0 active:scale-[0.99]"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--landing-surface-soft)] text-[var(--landing-accent)]">
                  <pillar.icon size={24} weight="duotone" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-[var(--landing-ink)]">{pillar.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-[var(--landing-ink-muted)]">{pillar.body}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--landing-accent-strong)]">
                  {pillar.action}
                  <ArrowUpRight size={16} weight="bold" className="transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120} className="mt-10 border-t border-white/10 pt-6">
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {facts.map((fact) => (
              <li key={fact} className="inline-flex items-center gap-2 text-sm font-medium text-[var(--landing-ink-muted)]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--landing-accent)]" />
                {fact}
              </li>
            ))}
            <li className="inline-flex items-center gap-2 text-sm font-medium text-[var(--landing-ink-muted)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--landing-brand)]" />
              {isEn ? `${lettersCount} letters sent home` : `${lettersCount} cartas enviadas a casa`}
            </li>
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
