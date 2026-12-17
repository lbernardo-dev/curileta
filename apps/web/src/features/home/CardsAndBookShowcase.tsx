'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowSquareOut, BookOpenText, Sparkle } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';
import type { Character } from '@curileta/cms';
import { AmazonMarketplaceLink } from '@/components/AmazonMarketplaceLink';

const FAN_ANGLES = ['-rotate-6', 'rotate-0 z-10 -translate-y-2', 'rotate-6'];

export function CardsAndBookShowcase({
  locale,
  characters,
  amazonCountry,
}: {
  locale: Locale;
  characters: Character[];
  amazonCountry: string | null;
}) {
  const isEn = locale === 'en';
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  const featuredChars = ['curileta', 'pompon', 'lulu']
    .map((slug) => characters.find((c) => c.slug === slug))
    .filter((c): c is Character => Boolean(c));
  const cards = featuredChars.length >= 3 ? featuredChars : characters.slice(0, 3);

  return (
    <section
      id="libros"
      aria-labelledby="cards-and-book-title"
      className="relative bg-[#FAF5E9] px-5 py-16 text-[#182920] sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-10">
        {/* Left: Fanned Collectible Character Cards */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <h2
            id="cards-and-book-title"
            className="font-display text-3xl font-semibold tracking-tight text-[#182920] sm:text-4xl"
          >
            {isEn ? 'Collect the Character Cards' : 'Colecciona las Tarjetas'}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#4A5B50]">
            {isEn
              ? 'Tap any explorer card to open their full passport, curious facts, and stats.'
              : 'Toca cualquier tarjeta para abrir su pasaporte, curiosidades y habilidades.'}
          </p>

          <div className="mt-8 flex items-center justify-center py-4 [perspective:1100px]">
            {cards.map((char, idx) => {
              const name = char.name;
              const imgSrc = `/images/characters/${char.slug}-main.webp`;
              const isHovered = hoveredCard === idx;

              return (
                <Link
                  key={char.id || char.slug}
                  href={`/${locale}/personajes/${char.slug}`}
                  onMouseEnter={() => setHoveredCard(idx)}
                  onMouseLeave={() => setHoveredCard(null)}
                  className={`relative -mx-3 flex h-56 w-40 flex-col justify-between overflow-hidden rounded-3xl border-[3px] border-white bg-gradient-to-b from-[#EBF6ED] via-white to-[#FFF4E0] p-3 shadow-[0_18px_38px_rgba(24,41,32,0.16)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] sm:h-64 sm:w-44 ${
                    FAN_ANGLES[idx] || ''
                  } ${isHovered ? '!z-30 !rotate-0 !-translate-y-4 scale-105 shadow-2xl' : ''}`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#2E7D32]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 shadow-sm">
                      <Sparkle size={11} weight="fill" className="text-amber-500" />
                      #{idx + 1}
                    </span>
                    <span className="rounded-full bg-[#182920]/10 px-2 py-0.5 text-[10px] font-mono text-[#182920]">
                      PASAPORTE
                    </span>
                  </div>

                  <div className="relative mx-auto h-32 w-32 overflow-hidden rounded-2xl bg-white/70">
                    <Image
                      src={imgSrc}
                      alt={name}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>

                  <div className="text-center">
                    <p className="font-display text-sm font-bold text-[#182920]">{name}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          <Link
            href={`/${locale}/personajes`}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D8D0BE] bg-white px-5 py-2.5 text-sm font-semibold text-[#182920] shadow-sm transition hover:bg-[#F3ECE0]"
          >
            <span>{isEn ? 'Explore all 19 characters' : 'Explorar los 19 personajes'}</span>
            <ArrowRight size={16} weight="bold" />
          </Link>
        </div>

        {/* Right: 3D Hardcover Book Showcase (La Vuelta al Mundo - 80 pages) */}
        <div className="flex flex-col items-center gap-6 rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-[0_18px_48px_rgba(24,41,32,0.08)] sm:flex-row sm:p-8">
          <div className="shrink-0 [perspective:1200px]">
            <Link
              href={`/${locale}/libros/las-aventuras-de-curileta`}
              className="group relative block h-64 w-48 overflow-hidden rounded-r-2xl rounded-l-sm shadow-[16px_22px_36px_rgba(24,41,32,0.28)] transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] [transform:rotateY(-14deg)] hover:[transform:rotateY(-3deg)_scale(1.03)]"
            >
              <Image
                src="/images/books/las-aventuras-de-curileta/portada.webp"
                alt={isEn ? 'The Adventures of Curileta: Around the World book cover' : 'Portada del libro Las Aventuras de Curileta: La Vuelta al Mundo'}
                fill
                sizes="200px"
                className="object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-[linear-gradient(90deg,rgba(0,0,0,0.35),transparent)]"
              />
            </Link>
          </div>

          <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E3A]">
              <BookOpenText size={14} weight="duotone" />
              <span>{isEn ? 'Official Book · 80 Pages' : 'Libro Oficial · 80 Páginas'}</span>
            </span>

            <h3 className="font-display text-2xl font-bold leading-tight text-[#182920] sm:text-3xl">
              {isEn ? 'Around the World' : 'La Vuelta al Mundo'}
            </h3>

            <p className="text-sm leading-relaxed text-[#4A5B50]">
              {isEn
                ? 'For parents, families, and schools: the illustrated 80-page expedition book available on Amazon.'
                : 'Para padres, familias y colegios: el cuento oficial ilustrado de 80 páginas disponible en Amazon.'}
            </p>

            <div className="flex flex-col items-center gap-2 pt-1 sm:items-start">
              <AmazonMarketplaceLink locale={locale} initialCountry={amazonCountry} compact />
              <a
                href="https://www.amazon.com/dp/B0H1ZR6RV7"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#DFD7C5] bg-[#FAF5E9] px-4 py-2 text-xs font-semibold text-[#182920] transition hover:bg-[#EFE6D3]"
              >
                <span>{isEn ? 'Hardcover Edition (B0H1ZR6RV7)' : 'Edición Tapa Dura (B0H1ZR6RV7)'}</span>
                <ArrowSquareOut size={14} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
