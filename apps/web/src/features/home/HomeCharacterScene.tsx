'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import type { Locale } from '@curileta/i18n';
import type { Character } from '@curileta/cms';
import { ArrowRight, Users } from '@phosphor-icons/react';
import { analytics } from '@curileta/analytics';
import { ContentImage } from '@/components/ContentImage';
import { Reveal } from './Reveal';

interface HomeCharacterSceneProps {
  locale: Locale;
  characters: Character[];
}

const FEATURED_ORDER = ['curileta', 'pompon', 'quetzal', 'lulu', 'bao', 'picu'];

const NAME_EN: Record<string, string> = {
  curileta: 'Curileta',
  pompon: 'Pompón',
  quetzal: 'Quetzal',
  lulu: 'Lulu the Llama',
  bao: 'Bao the Panda',
  picu: 'Picu the Puffin',
};

const ROLE_EN: Record<string, string> = {
  curileta: 'Explorer and cartographer',
  pompon: 'Guardian of the Enchanted Forest',
  quetzal: 'Guide of Teotihuacan',
  lulu: 'Keeper of the Andes',
  bao: 'Friend of the Great Wall',
  picu: 'Navigator of the northern ice',
};

function CharacterCard({
  character,
  locale,
  index,
}: {
  character: Character;
  locale: Locale;
  index: number;
}) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const isEn = locale === 'en';
  const name = isEn ? NAME_EN[character.id] || character.name : character.name;
  const role = isEn
    ? ROLE_EN[character.id] || character.passportRole?.en || character.passportRole?.es || character.species || ''
    : character.passportRole?.es || character.species || '';
  const image = character.mainImage?.url || `/images/characters/${character.slug}-main.webp`;

  const handlePointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const card = cardRef.current;
    if (!card || event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    card.style.setProperty('--tilt-x', `${(0.5 - y) * 7}deg`);
    card.style.setProperty('--tilt-y', `${(x - 0.5) * 7}deg`);
    card.style.setProperty('--glare-x', `${x * 100}%`);
    card.style.setProperty('--glare-y', `${y * 100}%`);
    card.dataset.tilting = 'true';
  };

  const handlePointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
    card.dataset.tilting = 'false';
  };

  return (
    <Reveal delay={index * 60} className="h-full">
      <Link
        ref={cardRef}
        href={`/${locale}/personajes/${character.slug}`}
        onClick={() => analytics.track({ name: 'character_open', properties: { characterId: character.id || character.slug } })}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="tilt-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--landing-surface)] transition-[transform,border-color,background-color] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-[var(--landing-accent)]/45 hover:bg-[var(--landing-surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)]"
        style={{ transform: 'perspective(900px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))' }}
      >
        <span className="tilt-glare" aria-hidden="true" />
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--landing-surface-soft)]">
          <ContentImage
            src={image}
            alt={character.mainImage?.alt?.[locale] || character.mainImage?.alt?.es || name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
            className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04]"
            loading="lazy"
          />
          <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/45 px-2 py-1 font-mono text-xs font-semibold text-white/90 backdrop-blur-sm">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-lg font-semibold leading-tight tracking-tight text-[var(--landing-ink)]">{name}</h3>
          <p className="mt-1 flex-1 text-xs leading-5 text-[var(--landing-ink-muted)]">{role}</p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--landing-accent-strong)]">
            {isEn ? 'Meet' : 'Conocer'}
            <ArrowRight size={14} weight="bold" className="transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

export function HomeCharacterScene({ locale, characters = [] }: HomeCharacterSceneProps) {
  const isEn = locale === 'en';
  const featured = FEATURED_ORDER.map((slug) =>
    characters.find((character) => character.slug === slug || character.id === slug)
  ).filter((character): character is Character => Boolean(character));

  const selection = featured.length >= 6 ? featured.slice(0, 6) : characters.slice(0, 6);

  return (
    <section id="escena-personajes" className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
      <div aria-hidden="true" className="landing-ambient right-[6%] top-10 h-72 w-72" />
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal className="max-w-2xl">
            <span className="landing-eyebrow">
              <Users size={14} weight="bold" aria-hidden="true" />
              {isEn ? 'The expedition crew' : 'La tripulación de la expedición'}
            </span>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--landing-ink)] sm:text-4xl lg:text-5xl" style={{ textWrap: 'balance' }}>
              {isEn ? 'Six friends. Nineteen explorers.' : 'Seis amigos. Diecinueve exploradores.'}
            </h2>
            <p className="mt-4 max-w-[680px] text-base leading-7 text-[var(--landing-ink-muted)]" style={{ textWrap: 'pretty' }}>
              {isEn
                ? 'Each stop of the journey has a local guide. These six travel with Curileta from the very first page.'
                : 'Cada parada del viaje tiene un guía local. Estos seis acompañan a Curileta desde la primera página.'}
            </p>
          </Reveal>

          <Reveal delay={80}>
            <Link
              href={`/${locale}/personajes`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-[var(--landing-surface)] px-5 py-3 text-sm font-semibold text-[var(--landing-ink)] transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-[var(--landing-accent)]/50 hover:bg-[var(--landing-surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] active:scale-[0.98]"
            >
              {isEn ? `See all ${characters.length} explorers` : `Ver los ${characters.length} exploradores`}
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {selection.map((character, index) => (
            <CharacterCard key={character.id || character.slug} character={character} locale={locale} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
