'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Sparkles } from 'lucide-react';
import { playError, playLevelUp } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface ShadowsGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
  paused?: boolean;
}

const TOTAL_LEVELS = 18;

const CAST = [
  { id: 'curileta', name: 'Curileta', src: '/images/characters/avatars/curileta.webp' },
  { id: 'pompon', name: 'Pompón', src: '/images/characters/avatars/pompon.webp' },
  { id: 'quetzal', name: 'Quetzal', src: '/images/characters/avatars/quetzal.webp' },
  { id: 'bao', name: 'Bao', src: '/images/characters/avatars/bao.webp' },
  { id: 'lulu', name: 'Lulú', src: '/images/characters/avatars/lulu.webp' },
  { id: 'emi', name: 'Emi', src: '/images/characters/avatars/emi.webp' },
  { id: 'lola', name: 'Lola', src: '/images/characters/avatars/lola.webp' },
  { id: 'gino', name: 'Gino', src: '/images/characters/avatars/gino.webp' },
  { id: 'basset', name: 'Basset', src: '/images/characters/avatars/basset.webp' },
  { id: 'canguro-mama', name: 'Canguro', src: '/images/characters/avatars/canguro-mama.webp' },
  { id: 'ornitorrinco', name: 'Orni', src: '/images/characters/avatars/ornitorrinco.webp' },
  { id: 'zipi-bot', name: 'Zipi-Bot', src: '/images/characters/avatars/zipi-bot.webp' },
];

function getShadowRound(level: number) {
  const target = CAST[(level * 5 + 2) % CAST.length];
  const optCount = level >= TOTAL_LEVELS - 1 ? 6 : level >= 10 ? 4 : 3;
  const others = CAST.filter((c) => c.id !== target.id)
    .map((c, idx) => ({ c, key: (idx * 17 + level * 23) % 47 }))
    .sort((a, b) => a.key - b.key)
    .slice(0, optCount - 1)
    .map((x) => x.c);

  const options = [target, ...others]
    .map((c, idx) => ({ c, key: (idx * 31 + level * 7) % 43 }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.c);

  return { target, options };
}

export function ShadowsGame({ locale, initialLevel, unlockedLevel, onLevelComplete, paused = false }: ShadowsGameProps) {
  const isEn = locale === 'en';
  const [level, setLevel] = useState(Math.min(initialLevel, TOTAL_LEVELS));
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const round = useMemo(() => getShadowRound(level), [level]);
  const isHardFinal = level >= TOTAL_LEVELS - 1;

  const selectLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setMistakes(0);
    setWon(false);
    setWrongId('');
  }, []);

  const choose = useCallback(
    (id: string) => {
      if (won) return;
      if (id !== round.target.id) {
        playError();
        setWrongId(id);
        setMistakes((m) => m + 1);
        return;
      }
      setWon(true);
      setWrongId('');
      playLevelUp();
      const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
      onLevelComplete(level, stars, level * 100 + Math.max(20, 90 - mistakes * 25));
    },
    [won, round.target.id, mistakes, level, onLevelComplete],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const opt = round.options[Number(e.key) - 1];
        if (opt) choose(opt.id);
      } else if ((e.key === 'Enter' || e.key === ' ') && won && level < TOTAL_LEVELS) {
        e.preventDefault();
        selectLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [round.options, choose, won, level, selectLevel, paused]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Who’s Hiding? · Level ${level}` : `¿Quién se esconde? · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Look at the shadow silhouette and find the hidden friend!' : 'Mira la sombra y descubre qué amigo está escondido.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: Math.min(unlockedLevel, TOTAL_LEVELS) }, (_, i) => i + 1).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => selectLevel(lvl)}
              className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                lvl === level ? 'bg-emerald-500 text-slate-950 shadow' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <GameGuidePanel
        locale={locale}
        steps={[
          { visual: '🔦', labelEs: 'Fíjate en la forma de las orejas, sombrero o pico en la sombra.', labelEn: 'Look closely at the ears, hat, or beak in the shadow.' },
          { visual: '🦊🦎', labelEs: 'Compara la silueta con las fotos de abajo.', labelEn: 'Compare the silhouette with the photos below.' },
          { visual: '👆1️⃣', labelEs: 'Toca al personaje correcto o pulsa su número en el teclado.', labelEn: 'Tap the right friend or press their number key.' },
        ]}
        parentGuide={{
          ageEs: '3 a 9 años (ideal para peques que aún no leen).',
          ageEn: 'Ages 3 to 9 (great for pre-readers).',
          skillEs: 'Percepción visual, discriminación figura-fondo y observación de detalles.',
          skillEn: 'Visual perception, figure-ground discrimination, and attention to detail.',
          tipEs: 'Pregúntale en qué detalle se ha fijado (por ejemplo, las gafas de Curileta o las orejas) para entrenar su observación.',
          tipEn: 'Ask them which detail gave it away (like Curileta’s glasses or ears) to build observation skills.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 text-center shadow-xl">
        <div className="mx-auto mb-7 flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-amber-400/50 bg-[#d8e8dc] p-2 shadow-inner sm:h-40 sm:w-40">
          <div className={`relative h-full w-full overflow-hidden rounded-full transition-transform duration-500 ${isHardFinal && !won ? 'rotate-12 scale-90' : ''}`}>
            <Image
              src={round.target.src}
              alt={won ? round.target.name : isEn ? 'Mystery shadow' : 'Sombra misteriosa'}
              fill
              sizes="160px"
              className={`object-cover transition-all duration-500 ${won ? 'brightness-100 contrast-100' : 'brightness-0 contrast-200'}`}
            />
          </div>
        </div>

        <div className={`mx-auto grid max-w-2xl gap-3.5 ${round.options.length === 6 ? 'grid-cols-2 sm:grid-cols-3' : round.options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
          {round.options.map((opt, idx) => {
            const isCorrect = won && opt.id === round.target.id;
            const isWrong = wrongId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all active:scale-95 ${
                  isCorrect
                    ? 'border-emerald-400 bg-emerald-500/25'
                    : isWrong
                      ? 'border-rose-400 bg-rose-500/20'
                      : 'border-white/15 bg-white/5 hover:border-amber-300 hover:bg-white/10'
                }`}
              >
                <div className="relative h-16 w-16 overflow-hidden rounded-full">
                  <Image src={opt.src} alt={opt.name} fill sizes="64px" className="object-cover" />
                </div>
                <span className="text-sm font-bold text-white">{opt.name}</span>
                <span className="font-mono text-[10px] text-slate-400">{idx + 1}</span>
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {isEn ? `Yes! It was ${round.target.name}!` : `¡Sí! ¡Era ${round.target.name}!`}
            </span>
            {level < TOTAL_LEVELS && (
              <button
                type="button"
                onClick={() => selectLevel(level + 1)}
                className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                {isEn ? `Next level (${level + 1})` : `Siguiente nivel (${level + 1})`} →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
