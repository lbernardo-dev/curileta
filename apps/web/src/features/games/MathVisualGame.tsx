'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Scale, Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { trimHintOptions } from './core/difficulty';
import { playError, playLevelUp } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GAME_MAX_LEVELS } from './gameProgress';

const TOTAL_LEVELS = GAME_MAX_LEVELS['math-visual'];

interface BalancePuzzle {
  leftA: number;
  leftB: number;
  op: '+' | '-';
  icon: string;
  answer: number;
  options: number[];
}

function buildPuzzle(level: number, seed: number): BalancePuzzle {
  const rng = createSeededRandom(seed);
  const icons = ['🍎', '⭐', '🍓', '🌰', '🍊'];
  const icon = icons[Math.floor(rng() * icons.length)] ?? '🍎';

  let leftA = 2;
  let leftB = 1;
  let op: '+' | '-' = '+';

  if (level <= 6) {
    leftA = 1 + Math.floor(rng() * 4);
    leftB = 1 + Math.floor(rng() * 3);
    op = '+';
  } else if (level <= 12) {
    leftA = 4 + Math.floor(rng() * 5);
    leftB = 1 + Math.floor(rng() * 3);
    op = rng() > 0.5 ? '-' : '+';
  } else if (level <= 16) {
    leftA = 6 + Math.floor(rng() * 6);
    leftB = 2 + Math.floor(rng() * 4);
    op = rng() > 0.45 ? '+' : '-';
  } else if (level === 17) {
    leftA = 8 + Math.floor(rng() * 4);
    leftB = 5 + Math.floor(rng() * 4);
    op = '+';
  } else {
    leftA = 14 + Math.floor(rng() * 6);
    leftB = 5 + Math.floor(rng() * 4);
    op = '-';
  }

  const answer = op === '+' ? leftA + leftB : leftA - leftB;
  const optCount = level >= TOTAL_LEVELS - 1 ? 4 : 3;
  const candidates = new Set<number>([answer]);
  let offset = 1;
  while (candidates.size < optCount) {
    const candidate = offset % 2 === 0 ? answer + Math.ceil(offset / 2) : Math.max(1, answer - Math.ceil(offset / 2));
    candidates.add(candidate);
    offset += 1;
  }

  const options = shuffleWithRng(Array.from(candidates), rng);

  return { leftA, leftB, op, icon, answer, options };
}

export function MathVisualGame({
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
  const [level, setLevel] = useState(Math.min(initialLevel, TOTAL_LEVELS));
  const [attempt, setAttempt] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongVal, setWrongVal] = useState<number | null>(null);

  const puzzleSeed = seed ?? hashStringToSeed(`math:${level}:${difficulty}:${attempt}`);
  const puzzle = useMemo(() => buildPuzzle(level, puzzleSeed), [level, puzzleSeed]);
  const options = useMemo(
    () => trimHintOptions(puzzle.options, (value) => value === puzzle.answer, difficulty),
    [difficulty, puzzle.answer, puzzle.options],
  );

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

  const selectLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setAttempt((a) => a + 1);
    setWon(false);
    setWrongVal(null);
    if (lvl === level) session.resetSession();
  }, [level, session]);

  const choose = useCallback(
    (val: number) => {
      if (won || paused) return;
      if (val !== puzzle.answer) {
        playError();
        setWrongVal(val);
        session.recordMistake({ costLife: true });
        return;
      }
      setWon(true);
      setWrongVal(null);
      playLevelUp();
      session.finishLevel({
        basePoints: 100,
        bonusCompleted: session.mistakes === 0,
      });
    },
    [won, paused, puzzle.answer, session],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const val = options[Number(e.key) - 1];
        if (val !== undefined) choose(val);
      } else if ((e.key === 'Enter' || e.key === ' ') && won && level < TOTAL_LEVELS) {
        e.preventDefault();
        selectLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [options, choose, won, level, selectLevel, paused]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image
            src="/images/characters/avatars/bao.webp"
            alt="Bao"
            width={52}
            height={52}
            className="h-13 w-13 shrink-0 rounded-full object-cover ring-2 ring-amber-300/60"
          />
          <div>
            <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {isEn ? `Forest Scale · Level ${level}` : `Balanza del Bosque · Nivel ${level}`}
            </h3>
            <p className="text-sm text-slate-300">
              {isEn ? 'Count the icons and balance both sides of the scale!' : '¡Cuenta los dibujos y equilibra los dos lados de la balanza!'}
            </p>
          </div>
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
        guideSeen={guideSeen}
        onGuideSeen={onGuideSeen}
        steps={[
          { visual: '🍎➕🍎', labelEs: 'Cuenta las frutas de la izquierda (o quita si ves el signo «−»).', labelEn: 'Count the items on the left (or take away if you see “−”).' },
          { visual: '⚖️', labelEs: 'Busca la bandeja que tiene la misma cantidad.', labelEn: 'Find the tray with the exact matching amount.' },
          { visual: '👆1️⃣', labelEs: 'Toca la bandeja correcta o pulsa 1, 2, 3 o 4.', labelEn: 'Tap the matching tray or press 1, 2, 3, or 4.' },
        ]}
        parentGuide={{
          ageEs: '4 a 10 años (visual, sin necesidad de leer texto).',
          ageEn: 'Ages 4 to 10 (visual, no reading required).',
          skillEs: 'Conteo visual, sumas y restas intuitivas y noción de equivalencia.',
          skillEn: 'Visual counting, intuitive addition/subtraction, and equivalence.',
          tipEs: 'Si es una resta («−»), tápales con el dedo los iconos de la segunda parte para que vean claramente cuántos quedan.',
          tipEn: 'For subtraction (“−”), cover the second group of icons with a finger so they can clearly count what remains.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 text-center shadow-xl">
        <div className="mx-auto mb-7 flex max-w-2xl flex-wrap items-center justify-center gap-4 rounded-2xl border border-white/10 bg-[#091913] p-5">
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl bg-white/5 px-3 py-2 text-2xl">
            {Array.from({ length: puzzle.leftA }, (_, i) => (
              <span key={i}>{puzzle.icon}</span>
            ))}
          </div>
          <span className="text-3xl font-bold text-amber-300">{puzzle.op}</span>
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl bg-white/5 px-3 py-2 text-2xl">
            {Array.from({ length: puzzle.leftB }, (_, i) => (
              <span key={i}>{puzzle.icon}</span>
            ))}
          </div>
          <Scale className="h-7 w-7 text-emerald-400" />
          <div className="flex min-w-20 items-center justify-center rounded-xl border-2 border-dashed border-amber-400 bg-amber-400/15 px-4 py-2 text-2xl font-bold text-amber-300">
            {won ? puzzle.answer : '?'}
          </div>
        </div>

        <div className={`mx-auto grid max-w-2xl gap-4 ${options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {options.map((opt, idx) => {
            const isCorrect = won && opt === puzzle.answer;
            const isWrong = wrongVal === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => choose(opt)}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 transition-all active:scale-95 ${
                  isCorrect
                    ? 'border-emerald-400 bg-emerald-500/25'
                    : isWrong
                      ? 'border-rose-400 bg-rose-500/20'
                      : 'border-white/15 bg-white/5 hover:border-amber-300 hover:bg-white/10'
                }`}
              >
                <span className="flex flex-wrap justify-center gap-0.5 text-lg leading-tight">
                  {Array.from({ length: Math.min(opt, 10) }, (_, i) => (
                    <span key={i}>{puzzle.icon}</span>
                  ))}
                  {opt > 10 && <span className="text-xs font-bold text-amber-300">+{opt - 10}</span>}
                </span>
                <span className="text-2xl font-bold text-white">{opt}</span>
                <span className="font-mono text-[10px] text-slate-400">{idx + 1}</span>
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {isEn ? 'Scale balanced!' : '¡Balanza equilibrada!'}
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
