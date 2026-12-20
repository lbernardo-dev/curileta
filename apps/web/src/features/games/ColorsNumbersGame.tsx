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
import { COLORS_NUMBERS_LEVELS } from './core/content/colorsNumbers';

export function ColorsNumbersGame({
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
  const totalLevels = COLORS_NUMBERS_LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const item = COLORS_NUMBERS_LEVELS[level - 1]!;
  const shuffledOptions = useMemo(() => {
    const rng = createSeededRandom(seed ?? hashStringToSeed(`colors:${level}:${difficulty}:${attempt}`));
    const shuffled = shuffleWithRng(item.options, rng);
    return trimHintOptions(shuffled, (opt) => opt.id === item.correctId, difficulty);
  }, [attempt, difficulty, item.correctId, item.options, level, seed]);

  const session = useGameSession({
    level,
    difficulty,
    paused,
    baseTimeSeconds: 45,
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
      if (optionId !== item.correctId) {
        playError();
        setWrongId(optionId);
        session.recordMistake({ costLife: true });
        return;
      }

      setWon(true);
      setWrongId('');
      playLevelUp();
      session.finishLevel({
        basePoints: 95,
        bonusCompleted: session.mistakes === 0,
      });
    },
    [won, paused, item.correctId, session],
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
        <div className="flex items-center gap-3.5">
          <Image
            src={item.avatar}
            alt={item.avatarName}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-amber-300/60"
          />
          <div>
            <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {isEn ? `Colors & Numbers · Level ${level}` : `Colores y Números · Nivel ${level}`}
            </h3>
            <p className="text-sm text-slate-300">{isEn ? item.promptEn : item.promptEs}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COLORS_NUMBERS_LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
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
          { visual: '🎨', labelEs: 'Mira el dibujo o mezcla de colores en el centro.', labelEn: 'Look at the color mix or items in the center.' },
          { visual: '🔢', labelEs: 'Cuenta con calma o piensa qué nuevo color aparece.', labelEn: 'Count carefully or think about the resulting color.' },
          { visual: '👆1️⃣', labelEs: 'Toca la respuesta correcta o pulsa las teclas 1, 2 o 3.', labelEn: 'Tap the right answer or press keys 1, 2, or 3.' },
        ]}
        parentGuide={{
          ageEs: '4 a 8 años.',
          ageEn: 'Ages 4 to 8.',
          skillEs: 'Teoría básica del color, conteo visual y sumas sencillas.',
          skillEn: 'Basic color mixing, visual counting, and early addition.',
          tipEs: 'Ideal para contar en voz alta con el dedo sobre la pantalla antes de elegir el número.',
          tipEn: 'Great for counting aloud while pointing at each icon on the screen before picking an answer.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 text-center shadow-xl">
        <div className="mx-auto mb-6 inline-flex min-h-28 items-center gap-4 rounded-2xl border border-white/10 bg-[#091913] px-8 py-5 text-3xl font-bold tracking-wider text-white sm:text-4xl">
          <Image src={item.avatar} alt={item.avatarName} width={56} height={56} className="h-14 w-14 rounded-full object-cover" />
          <span>{item.visual}</span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          {shuffledOptions.map((opt, idx) => {
            const isCorrect = won && opt.id === item.correctId;
            const isWrong = wrongId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className={`flex min-h-16 items-center justify-center gap-3 rounded-2xl border px-4 py-3 text-lg font-bold transition-all active:scale-95 ${
                  isCorrect
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-lg'
                    : isWrong
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : 'border-white/15 bg-white/5 text-white hover:border-emerald-400/50 hover:bg-white/10'
                }`}
              >
                {opt.swatch && (
                  <span className="h-6 w-6 shrink-0 rounded-full border border-white/40 shadow" style={{ backgroundColor: opt.swatch }} />
                )}
                <span>{isEn ? opt.labelEn : opt.labelEs}</span>
                <span className="ml-1 text-[11px] font-mono opacity-60">[{idx + 1}]</span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-slate-400">
          {isEn ? 'Keyboard: press 1, 2 or 3 · Enter: next level' : 'Teclado: pulsa 1, 2 o 3 · Enter: siguiente nivel'}
        </p>

        {won && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {isEn ? 'Spot on!' : '¡Acertaste!'}
            </span>
            {level < totalLevels && (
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
