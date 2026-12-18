'use client';

import { useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { RotateCcw, Sparkles } from 'lucide-react';
import { playError, playLevelUp, playTap } from './gameAudio';

interface WordSentenceGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
}

interface WordChallenge {
  mode: 'word' | 'sentence';
  icon: string;
  hintEs: string;
  hintEn: string;
  tokensEs: string[];
  tokensEn: string[];
}

const LEVELS: WordChallenge[] = [
  { mode: 'word', icon: '☀️', hintEs: 'Brilla en el cielo del bosque', hintEn: 'Shines in the forest sky', tokensEs: ['S', 'O', 'L'], tokensEn: ['S', 'U', 'N'] },
  { mode: 'word', icon: '🗺️', hintEs: 'Lo usa Curileta para no perderse', hintEn: 'Curileta uses it to find the way', tokensEs: ['M', 'A', 'P', 'A'], tokensEn: ['M', 'A', 'P'] },
  { mode: 'word', icon: '🌲', hintEs: 'Hogar mágico de Curileta', hintEn: 'Curileta’s magical home', tokensEs: ['B', 'O', 'S', 'Q', 'U', 'E'], tokensEn: ['F', 'O', 'R', 'E', 'S', 'T'] },
  { mode: 'word', icon: '🐶', hintEs: 'El mejor amigo de Curileta', hintEn: 'Curileta’s best friend', tokensEs: ['P', 'O', 'M', 'P', 'Ó', 'N'], tokensEn: ['P', 'O', 'M', 'P', 'Ó', 'N'] },
  { mode: 'sentence', icon: '🦎', hintEs: 'Ordena la frase sobre Curileta', hintEn: 'Order the sentence about Curileta', tokensEs: ['Curileta', 'explora', 'el', 'mundo'], tokensEn: ['Curileta', 'explores', 'the', 'world'] },
  { mode: 'sentence', icon: '✉️', hintEs: 'Ordena la frase sobre Pompón', hintEn: 'Order the sentence about Pompón', tokensEs: ['Pompón', 'lee', 'una', 'carta'], tokensEn: ['Pompón', 'reads', 'a', 'letter'] },
  { mode: 'sentence', icon: '🧭', hintEs: 'Ordena la frase de la aventura', hintEn: 'Order the adventure sentence', tokensEs: ['La', 'brújula', 'guía', 'nuestro', 'viaje'], tokensEn: ['The', 'compass', 'guides', 'our', 'journey'] },
  { mode: 'sentence', icon: '🌟', hintEs: 'Ordena el mensaje final', hintEn: 'Order the final message', tokensEs: ['Cada', 'lugar', 'guarda', 'una', 'historia'], tokensEn: ['Every', 'place', 'holds', 'a', 'story'] },
];

function deterministicShuffle<T>(items: T[], seed: number): Array<{ item: T; idx: number }> {
  return items
    .map((item, idx) => ({ item, idx, sortKey: ((idx * 37 + seed * 13) % 97) }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(({ item, idx }) => ({ item, idx }));
}

export function WordSentenceGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: WordSentenceGameProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);

  const challenge = LEVELS[level - 1];
  const targetTokens = isEn ? challenge.tokensEn : challenge.tokensEs;
  const shuffled = useMemo(() => deterministicShuffle(targetTokens, level), [targetTokens, level]);

  function resetLevel(targetLevel: number) {
    setLevel(targetLevel);
    setPickedIndices([]);
    setMistakes(0);
    setWon(false);
  }

  function pickToken(originalIdx: number) {
    if (won || pickedIndices.includes(originalIdx)) return;
    const expectedToken = targetTokens[pickedIndices.length];
    const pickedToken = targetTokens[originalIdx];

    if (pickedToken !== expectedToken) {
      playError();
      setMistakes((m) => m + 1);
      return;
    }

    playTap();
    const next = [...pickedIndices, originalIdx];
    setPickedIndices(next);

    if (next.length === targetTokens.length) {
      setWon(true);
      playLevelUp();
      const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      onLevelComplete(level, stars, level * 100 + Math.max(20, 100 - mistakes * 20));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            {challenge.mode === 'word'
              ? isEn ? `Word Builder · Level ${level}/${totalLevels}` : `Armar Palabras · Nivel ${level}/${totalLevels}`
              : isEn ? `Sentence Builder · Level ${level}/${totalLevels}` : `Armar Oraciones · Nivel ${level}/${totalLevels}`}
          </h3>
          <p className="text-sm text-slate-300">
            {challenge.icon} {isEn ? challenge.hintEn : challenge.hintEs}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.map((_, idx) => {
            const lvl = idx + 1;
            const locked = lvl > unlockedLevel;
            return (
              <button
                key={lvl}
                type="button"
                disabled={locked}
                onClick={() => resetLevel(lvl)}
                className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : locked
                      ? 'cursor-not-allowed bg-white/5 text-slate-500'
                      : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 shadow-xl">
        <div className="flex min-h-20 flex-wrap items-center justify-center gap-2.5 rounded-xl border border-dashed border-emerald-500/40 bg-[#091913] p-4">
          {targetTokens.map((token, slotIdx) => {
            const filledIdx = pickedIndices[slotIdx];
            const filled = filledIdx !== undefined;
            return (
              <span
                key={slotIdx}
                className={`inline-flex min-h-12 items-center justify-center rounded-xl border px-3.5 text-base font-bold transition-all sm:text-lg ${
                  filled
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-md'
                    : 'border-white/20 bg-white/5 text-transparent'
                } ${challenge.mode === 'word' ? 'min-w-12' : 'min-w-20'}`}
              >
                {filled ? targetTokens[filledIdx] : token}
              </span>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {shuffled.map(({ item, idx }) => {
            const used = pickedIndices.includes(idx);
            return (
              <button
                key={`${item}-${idx}`}
                type="button"
                disabled={used || won}
                onClick={() => pickToken(idx)}
                className={`min-h-12 rounded-xl border px-4 py-2 text-base font-bold transition-all active:scale-95 ${
                  used
                    ? 'cursor-default border-transparent bg-white/5 text-white/20'
                    : 'border-emerald-400/40 bg-emerald-500/20 text-white hover:bg-emerald-500/35'
                } ${challenge.mode === 'word' ? 'min-w-12' : ''}`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => resetLevel(level)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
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
