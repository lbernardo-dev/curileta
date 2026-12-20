'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { playError, playLevelUp, playTap } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { WORD_LEVELS } from './core/content/words';

export function WordSentenceGame({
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
  const totalLevels = WORD_LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [won, setWon] = useState(false);

  const challenge = WORD_LEVELS[level - 1]!;
  const targetTokens = isEn ? challenge.tokensEn : challenge.tokensEs;
  const shuffled = useMemo(() => {
    const rng = createSeededRandom(seed ?? hashStringToSeed(`words:${level}:${difficulty}:${attempt}`));
    return shuffleWithRng(
      targetTokens.map((item, idx) => ({ item, idx })),
      rng,
    );
  }, [attempt, difficulty, level, seed, targetTokens]);

  const session = useGameSession({
    level,
    difficulty,
    paused,
    supportsTimer: false,
    supportsLives: true,
    finished: won,
    onLevelComplete,
    onLevelFail,
    onHudUpdate,
  });

  const resetLevel = useCallback((targetLevel: number) => {
    setLevel(targetLevel);
    setAttempt((a) => a + 1);
    setPickedIndices([]);
    setWon(false);
    if (targetLevel === level) session.resetSession();
  }, [level, session]);

  const pickToken = useCallback(
    (originalIdx: number) => {
      if (won || paused || pickedIndices.includes(originalIdx)) return;
      const expectedToken = targetTokens[pickedIndices.length];
      const pickedToken = targetTokens[originalIdx];

      if (pickedToken !== expectedToken) {
        playError();
        session.recordMistake({ costLife: true });
        return;
      }

      playTap();
      const next = [...pickedIndices, originalIdx];
      setPickedIndices(next);

      if (next.length === targetTokens.length) {
        setWon(true);
        playLevelUp();
        session.finishLevel({
          basePoints: 105,
          bonusObjectives: challenge.mode === 'sentence' ? 1 : 0,
          bonusCompleted: session.mistakes === 0,
        });
      }
    },
    [won, paused, pickedIndices, targetTokens, session, challenge.mode],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (paused) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (event.key === 'Enter' && won && level < totalLevels) {
        event.preventDefault();
        resetLevel(level + 1);
        return;
      }
      if (event.key === 'Backspace' && !won) {
        event.preventDefault();
        setPickedIndices((prev) => prev.slice(0, -1));
        return;
      }
      if (event.key.toLowerCase() === 'r' && challenge.mode === 'sentence') {
        event.preventDefault();
        resetLevel(level);
        return;
      }

      if (/^[1-9]$/.test(event.key)) {
        const slot = Number(event.key) - 1;
        if (shuffled[slot]) pickToken(shuffled[slot].idx);
        return;
      }

      if (challenge.mode === 'word' && /^[a-zA-ZáéíóúÁÉÍÓÚñÑ]$/.test(event.key)) {
        const keyNorm = event.key.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const match = shuffled.find(
          ({ item, idx }) => !pickedIndices.includes(idx) && item.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === keyNorm,
        );
        if (match) pickToken(match.idx);
        else {
          playError();
          session.recordMistake({ costLife: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [won, level, totalLevels, challenge.mode, shuffled, pickedIndices, pickToken, resetLevel, paused, session]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Image
            src={challenge.avatar}
            alt={challenge.avatarName}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-amber-300/60"
          />
          <div>
            <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {challenge.mode === 'word'
                ? isEn ? `Word Builder · Level ${level}` : `Armar Palabras · Nivel ${level}`
                : isEn ? `Sentence Builder · Level ${level}` : `Armar Oraciones · Nivel ${level}`}
            </h3>
            <p className="text-sm text-slate-300">{isEn ? challenge.hintEn : challenge.hintEs}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WORD_LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
            const lvl = idx + 1;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => resetLevel(lvl)}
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
          { visual: '👀', labelEs: 'Lee la pista arriba junto al personaje de Curileta.', labelEn: 'Read the clue at the top next to Curileta’s friend.' },
          { visual: '🔤', labelEs: 'Toca las letras/palabras en orden o escríbelas en tu teclado.', labelEn: 'Tap letters/words in order or type them on your keyboard.' },
          { visual: '⌫', labelEs: 'Si te equivocas, pulsa Retroceso o Reiniciar para intentarlo.', labelEn: 'If you need a fix, press Backspace or Reset anytime.' },
        ]}
        parentGuide={{
          ageEs: '5 a 11 años.',
          ageEn: 'Ages 5 to 11.',
          skillEs: 'Lectoescritura, ortografía, vocabulario y estructura de oraciones.',
          skillEn: 'Reading, spelling, vocabulary, and sentence structure.',
          tipEs: 'Los primeros 4 niveles son palabras letra a letra y los últimos 4 frases completas. Léanlas juntos en voz alta al terminar.',
          tipEn: 'Levels 1–4 build words letter by letter and levels 5–8 arrange full sentences. Read them aloud together once solved!',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 shadow-xl">
        <div className="flex min-h-24 flex-wrap items-center justify-center gap-3 rounded-xl border border-dashed border-emerald-500/40 bg-[#091913] p-5">
          {targetTokens.map((token, slotIdx) => {
            const filledIdx = pickedIndices[slotIdx];
            const filled = filledIdx !== undefined;
            return (
              <span
                key={slotIdx}
                className={`inline-flex min-h-14 items-center justify-center rounded-xl border px-4 text-lg font-bold transition-all sm:text-xl ${
                  filled
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-md'
                    : 'border-white/20 bg-white/5 text-transparent'
                } ${challenge.mode === 'word' ? 'min-w-14' : 'min-w-24'}`}
              >
                {filled ? targetTokens[filledIdx] : token}
              </span>
            );
          })}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {shuffled.map(({ item, idx }, visualSlot) => {
            const used = pickedIndices.includes(idx);
            return (
              <button
                key={`${item}-${idx}`}
                type="button"
                disabled={used || won}
                onClick={() => pickToken(idx)}
                className={`relative min-h-14 rounded-xl border px-5 py-2.5 text-lg font-bold transition-all active:scale-95 ${
                  used
                    ? 'cursor-default border-transparent bg-white/5 text-white/20'
                    : 'border-emerald-400/40 bg-emerald-500/20 text-white hover:bg-emerald-500/35'
                } ${challenge.mode === 'word' ? 'min-w-14' : ''}`}
              >
                <span>{item}</span>
                {!used && visualSlot < 9 && (
                  <span className="ml-2 text-[10px] font-mono text-emerald-300/70">{visualSlot + 1}</span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          {challenge.mode === 'word'
            ? isEn ? 'Keyboard: type letters or 1–9 · Backspace: reset' : 'Teclado: escribe las letras o pulsa 1–9 · Retroceso: reiniciar'
            : isEn ? 'Keyboard: press 1–9 to pick words · R: reset' : 'Teclado: pulsa 1–9 para elegir palabras · R: reiniciar'}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => resetLevel(level)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Reset' : 'Reiniciar'}
          </button>

          {won && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'Great job!' : '¡Muy bien!'}
              </span>
              {level < totalLevels && (
                <button
                  type="button"
                  onClick={() => resetLevel(level + 1)}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  {isEn ? `Next level (${level + 1})` : `Siguiente nivel (${level + 1})`} →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
