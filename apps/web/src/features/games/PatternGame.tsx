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
import { GAME_MAX_LEVELS } from './gameProgress';

const TOTAL_LEVELS = GAME_MAX_LEVELS['pattern'];

const TOKENS = [
  { id: 'curileta', name: 'Curileta', src: '/images/characters/avatars/curileta.webp' },
  { id: 'pompon', name: 'Pompón', src: '/images/characters/avatars/pompon.webp' },
  { id: 'bao', name: 'Bao', src: '/images/characters/avatars/bao.webp' },
  { id: 'quetzal', name: 'Quetzal', src: '/images/characters/avatars/quetzal.webp' },
  { id: 'lulu', name: 'Lulú', src: '/images/characters/avatars/lulu.webp' },
  { id: 'emi', name: 'Emi', src: '/images/characters/avatars/emi.webp' },
];

function getLevelPattern(level: number, seed: number) {
  const rng = createSeededRandom(seed);
  const rotated = shuffleWithRng(TOKENS, rng);
  const a = rotated[0]!;
  const b = rotated[1]!;
  const c = rotated[2]!;
  const d = rotated[3]!;

  let sequence: typeof TOKENS = [];
  let answer = a;

  if (level <= 5) {
    sequence = [a, b, a, b, a];
    answer = b;
  } else if (level <= 10) {
    sequence = [a, a, b, a, a];
    answer = b;
  } else if (level <= 14) {
    sequence = [a, b, c, a, b];
    answer = c;
  } else if (level <= 16) {
    sequence = [a, b, b, c, a, b, b];
    answer = c;
  } else if (level === 17) {
    sequence = [a, b, c, d, a, b, c];
    answer = d;
  } else {
    sequence = [a, a, b, c, a, a, b];
    answer = c;
  }

  const optionsCount = level >= 15 ? 4 : 3;
  const pool = [a, b, c, d].slice(0, optionsCount);
  const options = shuffleWithRng(pool, rng);

  return { sequence, answer, options };
}

export function PatternGame({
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
  const [wrongId, setWrongId] = useState('');

  const puzzleSeed = seed ?? hashStringToSeed(`pattern:${level}:${difficulty}:${attempt}`);
  const puzzle = useMemo(() => getLevelPattern(level, puzzleSeed), [level, puzzleSeed]);
  const options = useMemo(
    () => trimHintOptions(puzzle.options, (opt) => opt.id === puzzle.answer.id, difficulty),
    [difficulty, puzzle.answer.id, puzzle.options],
  );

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

  const selectLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setAttempt((a) => a + 1);
    setWon(false);
    setWrongId('');
    if (lvl === level) session.resetSession();
  }, [level, session]);

  const choose = useCallback(
    (id: string) => {
      if (won || paused) return;
      if (id !== puzzle.answer.id) {
        playError();
        setWrongId(id);
        session.recordMistake({ costLife: true });
        return;
      }
      setWon(true);
      setWrongId('');
      playLevelUp();
      session.finishLevel({
        basePoints: 100,
        bonusCompleted: session.mistakes === 0,
      });
    },
    [won, paused, puzzle.answer.id, session],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const opt = options[Number(e.key) - 1];
        if (opt) choose(opt.id);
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
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Magic Sequence · Level ${level}` : `Serie Mágica · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Which friend comes next in the line?' : '¿Qué amigo sigue al final de la fila?'}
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
        guideSeen={guideSeen}
        onGuideSeen={onGuideSeen}
        steps={[
          { visual: '👀', labelEs: 'Observa el orden en que se repiten los personajes.', labelEn: 'Look at how the characters repeat in order.' },
          { visual: '❓', labelEs: 'Piensa quién debería ir en el hueco del signo «?».', labelEn: 'Figure out who belongs in the “?” spot.' },
          { visual: '👆1️⃣', labelEs: 'Toca la foto correcta o pulsa 1, 2, 3 o 4.', labelEn: 'Tap the right photo or press 1, 2, 3, or 4.' },
        ]}
        parentGuide={{
          ageEs: '3 a 9 años (sin necesidad de saber leer).',
          ageEn: 'Ages 3 to 9 (no reading required).',
          skillEs: 'Pensamiento lógico, reconocimiento de patrones y razonamiento matemático temprano.',
          skillEn: 'Logical thinking, pattern recognition, and early mathematical reasoning.',
          tipEs: 'Leer la fila en voz alta («Curileta, Pompón, Curileta, Pompón…») ayuda muchísimo a que descubran el ritmo.',
          tipEn: 'Saying the row aloud (“Curileta, Pompón, Curileta, Pompón…”) helps kids hear the pattern right away.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 text-center shadow-xl">
        <div className="mx-auto mb-7 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#091913] p-5">
          {puzzle.sequence.map((item, idx) => (
            <div key={idx} className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white/20 sm:h-16 sm:w-16">
              <Image src={item.src} alt={item.name} fill sizes="64px" className="object-cover" />
            </div>
          ))}
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-amber-400/15 text-2xl font-bold text-amber-300 sm:h-16 sm:w-16">
            {won ? (
              <Image src={puzzle.answer.src} alt={puzzle.answer.name} width={64} height={64} className="h-full w-full rounded-full object-cover" />
            ) : (
              '?'
            )}
          </div>
        </div>

        <div className={`mx-auto grid max-w-2xl gap-4 ${options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
          {options.map((opt, idx) => {
            const isCorrect = won && opt.id === puzzle.answer.id;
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
              {isEn ? 'Pattern solved!' : '¡Serie completada!'}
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
