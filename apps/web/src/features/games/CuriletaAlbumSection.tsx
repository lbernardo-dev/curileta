'use client';

import Image from 'next/image';
import type { Locale } from '@curileta/i18n';
import { BookOpen, Lock, Star } from '@phosphor-icons/react';
import { CURILETA_ALBUM_CARDS } from './core/album';

export function CuriletaAlbumSection({
  locale,
  totalStars,
}: {
  locale: Locale;
  totalStars: number;
}) {
  const isEn = locale === 'en';
  const unlockedCount = CURILETA_ALBUM_CARDS.filter((card) => totalStars >= card.requiredStars).length;
  const pct = Math.round((unlockedCount / CURILETA_ALBUM_CARDS.length) * 100);

  return (
    <section
      aria-label={isEn ? 'Curileta album' : 'Álbum de Curileta'}
      className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
            <BookOpen size={22} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isEn ? 'Curileta Sticker Album' : 'Álbum de Cromos de Curileta'}
            </h2>
            <p className="text-xs text-emerald-200/75">
              {isEn
                ? 'Unlock official friends as you gather stars across all games.'
                : 'Desbloquea a los amigos oficiales reuniendo estrellas en cualquier juego.'}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs font-bold text-amber-200">
          {unlockedCount}/{CURILETA_ALBUM_CARDS.length} ({pct}%)
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {CURILETA_ALBUM_CARDS.map((card) => {
          const unlocked = totalStars >= card.requiredStars;
          return (
            <article
              key={card.id}
              className={`flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                unlocked
                  ? 'border-amber-300/40 bg-[#132e24]'
                  : 'border-[#1f3a2e] bg-[#091812] opacity-75'
              }`}
            >
              <div className="relative mb-2.5 h-16 w-16 overflow-hidden rounded-full border-2 border-white/15 bg-[#07140f]">
                <Image
                  src={card.image}
                  alt={isEn ? card.titleEn : card.titleEs}
                  fill
                  sizes="64px"
                  className={`object-cover ${unlocked ? '' : 'brightness-0 opacity-40'}`}
                />
                {!unlocked && (
                  <span className="absolute inset-0 flex items-center justify-center text-amber-200">
                    <Lock size={20} weight="bold" aria-hidden="true" />
                  </span>
                )}
              </div>
              <h3 className="text-xs font-bold text-white">
                {isEn ? card.titleEn : card.titleEs}
              </h3>
              {unlocked ? (
                <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-emerald-100/75">
                  {isEn ? card.captionEn : card.captionEs}
                </p>
              ) : (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                  <Star size={12} weight="fill" aria-hidden="true" />
                  {card.requiredStars}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
