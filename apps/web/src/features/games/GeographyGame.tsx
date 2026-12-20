'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { trimHintOptions } from './core/difficulty';
import { playError, playLevelUp } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GEOGRAPHY_LEVELS, STOP_COORDS } from './core/content/geography';

export function GeographyGame({
  locale,
  initialLevel,
  unlockedLevel,
  difficulty = 'explorer',
  seed,
  onLevelComplete,
  onLevelFail,
  onHudUpdate,
  paused = false,
  guideSeen,
  onGuideSeen,
}: GameComponentProps) {
  const isEn = locale === 'en';
  const totalLevels = GEOGRAPHY_LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const stop = GEOGRAPHY_LEVELS[level - 1]!;
  const shuffledOptions = useMemo(() => {
    const rng = createSeededRandom(seed ?? hashStringToSeed(`geo:${level}:${difficulty}:${attempt}`));
    const shuffled = shuffleWithRng(stop.options, rng);
    return trimHintOptions(shuffled, (opt) => opt.id === stop.correctId, difficulty);
  }, [attempt, difficulty, level, seed, stop.correctId, stop.options]);
  const coords = STOP_COORDS[stop.correctId] ?? { x: 180, y: 80, regionEs: 'Mundo', regionEn: 'World' };

  const session = useGameSession({
    level,
    difficulty,
    paused,
    baseTimeSeconds: 50,
    supportsTimer: true,
    supportsLives: true,
    finished: won,
    onLevelComplete,
    onLevelFail,
    onHudUpdate,
  });

  const selectLevel = useCallback((target: number) => {
    setLevel(target);
    setAttempt((a) => a + 1);
    setWon(false);
    setWrongId('');
    if (target === level) session.resetSession();
  }, [level, session]);

  const choose = useCallback(
    (optionId: string) => {
      if (won || paused) return;
      if (optionId !== stop.correctId) {
        playError();
        setWrongId(optionId);
        session.recordMistake({ costLife: true });
        return;
      }

      setWon(true);
      setWrongId('');
      playLevelUp();
      session.finishLevel({
        basePoints: 105,
        bonusCompleted: session.mistakes === 0,
      });
    },
    [won, paused, stop.correctId, session],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3'].includes(e.key)) {
        const opt = shuffledOptions[Number(e.key) - 1];
        if (opt) choose(opt.id);
      } else if ((e.key === 'Enter' || e.key === ' ') && won && level < totalLevels) {
        e.preventDefault();
        selectLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shuffledOptions, choose, won, level, totalLevels, selectLevel, paused]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Secret Atlas · Stop ${level}` : `Atlas Secreto · Parada ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Read the clue and guess which country Curileta is visiting!' : 'Lee la pista y adivina qué país está visitando Curileta.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GEOGRAPHY_LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
            const lvl = idx + 1;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => selectLevel(lvl)}
                className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      <GameGuidePanel
        locale={locale}
        guideSeen={guideSeen}
        onGuideSeen={onGuideSeen}
        steps={[
          { visual: '🔍', labelEs: 'Lee la pista de viaje que te da el amigo de Curileta.', labelEn: 'Read the travel clue from Curileta’s friend.' },
          { visual: '🌍', labelEs: 'Elige el país correcto tocándolo o pulsando 1, 2 o 3.', labelEn: 'Pick the matching country by tapping or pressing 1, 2, or 3.' },
          { visual: '🧭', labelEs: 'Descubre un dato curioso real de cada parada del mundo.', labelEn: 'Unlock a fun real-world fact at every stop.' },
        ]}
        parentGuide={{
          ageEs: '6 a 12 años.',
          ageEn: 'Ages 6 to 12.',
          skillEs: 'Comprensión lectora, cultura general y geografía del mundo.',
          skillEn: 'Reading comprehension, world cultures, and geography.',
          tipEs: 'Si el peque aún está empezando a leer, léanle la pista en voz alta y pregúntenle qué animal, comida o monumento le da la pista.',
          tipEn: 'If your child is still learning to read, read the clue aloud and ask which animal, food, or landmark gives away the country.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-5 sm:p-8 shadow-xl">
        <div className="mx-auto mb-5 max-w-md overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#071610] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <span>{isEn ? 'Expedition Radar' : 'Radar de expedición'}</span>
            <span>{isEn ? coords.regionEn : coords.regionEs}</span>
          </div>
          <svg viewBox="0 0 360 180" className="h-auto w-full" role="img" aria-label={isEn ? `World map highlighting ${coords.regionEn}` : `Mapa mundial señalando ${coords.regionEs}`}>
            <rect width="360" height="180" rx="12" fill="#081c14" />
            {/* Simplified continent silhouettes */}
            <path d="M55,35 L110,30 L118,58 L95,78 L72,82 L58,60 Z" fill="#174633" />
            <path d="M88,88 L128,96 L132,126 L108,150 L92,130 Z" fill="#174633" />
            <path d="M150,30 L205,32 L202,62 L156,62 Z" fill="#174633" />
            <path d="M158,66 L210,70 L214,116 L186,136 L160,104 Z" fill="#174633" />
            <path d="M210,36 L305,40 L314,82 L262,92 L222,78 Z" fill="#174633" />
            <path d="M276,108 L328,114 L326,144 L280,142 Z" fill="#174633" />
            <path d="M85,158 L275,158 L260,172 L100,172 Z" fill="#1e4d3b" />
            <circle cx={coords.x} cy={coords.y} r="14" fill="#fbbf24" fillOpacity="0.22" />
            <circle cx={coords.x} cy={coords.y} r="6" fill="#fbbf24" stroke="#064e3b" strokeWidth="2" />
          </svg>
        </div>

        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/50 bg-[#091913] text-5xl shadow-inner">
            {won ? (
              <span>{stop.badge}</span>
            ) : (
              <Image src={stop.avatar} alt={stop.avatarName} width={96} height={96} className="h-full w-full object-cover" />
            )}
          </div>
          <p className="text-base font-medium leading-7 text-white sm:text-xl">
            “{isEn ? stop.clueEn : stop.clueEs}”
          </p>
        </div>

        <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
          {shuffledOptions.map((opt, idx) => {
            const isCorrect = won && opt.id === stop.correctId;
            const isWrong = wrongId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className={`min-h-16 rounded-2xl border px-4 py-3 text-lg font-bold transition-all active:scale-95 ${
                  isCorrect
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-lg'
                    : isWrong
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : 'border-white/15 bg-white/5 text-white hover:border-emerald-400/50 hover:bg-white/10'
                }`}
              >
                <span>{isEn ? opt.labelEn : opt.labelEs}</span>
                <span className="ml-2 text-xs font-mono opacity-60">[{idx + 1}]</span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          {isEn ? 'Keyboard: press 1, 2 or 3 · Enter: next stop' : 'Teclado: pulsa 1, 2 o 3 · Enter: siguiente parada'}
        </p>

        {won && (
          <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-center">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {isEn ? stop.factEn : stop.factEs}
            </p>
            {level < totalLevels && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => selectLevel(level + 1)}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  {isEn ? `Next stop (${level + 1})` : `Siguiente parada (${level + 1})`} →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
