'use client';

import Link from 'next/link';
import type { Locale } from '@curileta/i18n';
import { Compass, Lock, Play, Star } from '@phosphor-icons/react';
import { GAME_CATALOG } from './gameCatalog';
import type { GamesProgressState } from './gameProgress';

interface WorldStop {
  id: string;
  nameEs: string;
  nameEn: string;
  requiredStars: number;
  gameKey: (typeof GAME_CATALOG)[number]['key'];
}

const ADVENTURE_WORLDS: readonly WorldStop[] = [
  { id: 'forest', nameEs: 'Bosque Encantado', nameEn: 'Enchanted Forest', requiredStars: 0, gameKey: 'labyrinth' },
  { id: 'river', nameEs: 'Río de Trazos', nameEn: 'Tracing River', requiredStars: 5, gameKey: 'tracing' },
  { id: 'village', nameEs: 'Pueblo de Palabras', nameEn: 'Word Village', requiredStars: 12, gameKey: 'words' },
  { id: 'meadow', nameEs: 'Pradera de Colores', nameEn: 'Color Meadow', requiredStars: 20, gameKey: 'colors-numbers' },
  { id: 'island', nameEs: 'Isla del Atlas', nameEn: 'Atlas Island', requiredStars: 30, gameKey: 'geography' },
  { id: 'clouds', nameEs: 'Nubes de Vuelo', nameEn: 'Cloud Flight', requiredStars: 42, gameKey: 'arcade' },
  { id: 'castle', nameEs: 'Castillo Musical', nameEn: 'Music Castle', requiredStars: 56, gameKey: 'music' },
  { id: 'stars', nameEs: 'Mundo de Estrellas', nameEn: 'World of Stars', requiredStars: 72, gameKey: 'math-visual' },
];

export function AdventureMapSection({
  locale,
  totalStars,
  state,
}: {
  locale: Locale;
  totalStars: number;
  state: GamesProgressState;
}) {
  const isEn = locale === 'en';

  return (
    <section
      aria-label={isEn ? 'Adventure map' : 'Mapa de aventuras'}
      className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
            <Compass size={22} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isEn ? 'Curileta Adventure Map' : 'Mapa de Aventuras de Curileta'}
            </h2>
            <p className="text-xs text-emerald-200/75">
              {isEn
                ? 'Collect stars in any game to light up new worlds along the expedition!'
                : '¡Consigue estrellas en cualquier juego para iluminar nuevos mundos del viaje!'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-300">
          <Star size={14} weight="fill" aria-hidden="true" />
          {totalStars} {isEn ? 'stars' : 'estrellas'}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ADVENTURE_WORLDS.map((world, idx) => {
          const unlocked = totalStars >= world.requiredStars;
          const gameEntry = state.games[world.gameKey];
          const nextWorld = ADVENTURE_WORLDS[idx + 1];
          const isCurrent = unlocked && (!nextWorld || totalStars < nextWorld.requiredStars);

          return (
            <div
              key={world.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                isCurrent
                  ? 'border-amber-300/70 bg-amber-400/10'
                  : unlocked
                    ? 'border-emerald-400/35 bg-[#122c22]'
                    : 'border-[#1f3a2e] bg-[#0a1a14] opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    {isEn ? `World ${idx + 1}` : `Mundo ${idx + 1}`}
                  </span>
                  {unlocked ? (
                    <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                      {isCurrent ? (isEn ? 'Current' : 'Actual') : (isEn ? 'Open' : 'Abierto')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-200/80">
                      <Lock size={12} weight="bold" aria-hidden="true" />
                      {world.requiredStars} ⭐
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-white">
                  {isEn ? world.nameEn : world.nameEs}
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  {isEn
                    ? `Level ${gameEntry.unlockedLevel} ready`
                    : `Nivel ${gameEntry.unlockedLevel} listo`}
                </p>
              </div>

              <Link
                href={`/${locale}/juegos/${world.gameKey}?level=${gameEntry.unlockedLevel}`}
                className={`mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                  unlocked
                    ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                    : 'border border-[#2a4a3b] bg-[#10281e] text-emerald-100 hover:border-emerald-400'
                }`}
              >
                <Play size={14} weight="fill" aria-hidden="true" />
                <span>{isEn ? 'Explore' : 'Explorar'}</span>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
