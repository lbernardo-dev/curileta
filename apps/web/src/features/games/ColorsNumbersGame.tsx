'use client';

import { useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Sparkles } from 'lucide-react';
import { playError, playLevelUp } from './gameAudio';

interface ColorsNumbersGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
}

interface Challenge {
  kind: 'color' | 'number';
  promptEs: string;
  promptEn: string;
  visual: string;
  options: Array<{ id: string; labelEs: string; labelEn: string; swatch?: string }>;
  correctId: string;
}

const LEVELS: Challenge[] = [
  {
    kind: 'color',
    promptEs: '¿De qué color es nuestra exploradora Curileta?',
    promptEn: 'What color is our explorer Curileta?',
    visual: '🦎',
    options: [
      { id: 'green', labelEs: 'Verde', labelEn: 'Green', swatch: '#22C55E' },
      { id: 'purple', labelEs: 'Morado', labelEn: 'Purple', swatch: '#A855F7' },
      { id: 'blue', labelEs: 'Azul', labelEn: 'Blue', swatch: '#3B82F6' },
    ],
    correctId: 'green',
  },
  {
    kind: 'color',
    promptEs: 'Si mezclamos Rojo + Amarillo, ¿qué color sale?',
    promptEn: 'If we mix Red + Yellow, what color do we get?',
    visual: '🔴 + 🟡 = ?',
    options: [
      { id: 'orange', labelEs: 'Naranja', labelEn: 'Orange', swatch: '#F97316' },
      { id: 'blue', labelEs: 'Azul', labelEn: 'Blue', swatch: '#3B82F6' },
      { id: 'green', labelEs: 'Verde', labelEn: 'Green', swatch: '#22C55E' },
    ],
    correctId: 'orange',
  },
  {
    kind: 'color',
    promptEs: 'Si mezclamos Azul + Amarillo, ¿qué color aparece?',
    promptEn: 'If we mix Blue + Yellow, what color appears?',
    visual: '🔵 + 🟡 = ?',
    options: [
      { id: 'pink', labelEs: 'Rosa', labelEn: 'Pink', swatch: '#EC4899' },
      { id: 'green', labelEs: 'Verde', labelEn: 'Green', swatch: '#22C55E' },
      { id: 'brown', labelEs: 'Marrón', labelEn: 'Brown', swatch: '#92400E' },
    ],
    correctId: 'green',
  },
  {
    kind: 'color',
    promptEs: '¿Qué color sale al mezclar Rojo + Blanco?',
    promptEn: 'What color comes from mixing Red + White?',
    visual: '🔴 + ⚪ = ?',
    options: [
      { id: 'pink', labelEs: 'Rosa', labelEn: 'Pink', swatch: '#F472B6' },
      { id: 'black', labelEs: 'Negro', labelEn: 'Black', swatch: '#1E293B' },
      { id: 'yellow', labelEs: 'Amarillo', labelEn: 'Yellow', swatch: '#FACC15' },
    ],
    correctId: 'pink',
  },
  {
    kind: 'number',
    promptEs: '¿Cuántas brújulas lleva Curileta en su mesa?',
    promptEn: 'How many compasses does Curileta have?',
    visual: '🧭 🧭 🧭 🧭',
    options: [
      { id: '3', labelEs: '3', labelEn: '3' },
      { id: '4', labelEs: '4', labelEn: '4' },
      { id: '5', labelEs: '5', labelEn: '5' },
    ],
    correctId: '4',
  },
  {
    kind: 'number',
    promptEs: 'Cuenta todas las estrellas del cielo de hoy',
    promptEn: 'Count all the stars in tonight’s sky',
    visual: '⭐ ⭐ ⭐ ⭐ ⭐ ⭐ ⭐',
    options: [
      { id: '6', labelEs: '6', labelEn: '6' },
      { id: '7', labelEs: '7', labelEn: '7' },
      { id: '8', labelEs: '8', labelEn: '8' },
    ],
    correctId: '7',
  },
  {
    kind: 'number',
    promptEs: 'Pompón tiene 3 cartas y llegan 2 más. ¿Cuántas tiene?',
    promptEn: 'Pompón has 3 letters and 2 more arrive. How many now?',
    visual: '✉️✉️✉️ + ✉️✉️',
    options: [
      { id: '4', labelEs: '4', labelEn: '4' },
      { id: '5', labelEs: '5', labelEn: '5' },
      { id: '6', labelEs: '6', labelEn: '6' },
    ],
    correctId: '5',
  },
  {
    kind: 'number',
    promptEs: 'En la mochila hay 4 libros y 4 sellos. ¿Cuántas cosas hay?',
    promptEn: 'In the backpack there are 4 books and 4 stamps. Total?',
    visual: '🎒 4 + 4 = ?',
    options: [
      { id: '7', labelEs: '7', labelEn: '7' },
      { id: '8', labelEs: '8', labelEn: '8' },
      { id: '9', labelEs: '9', labelEn: '9' },
    ],
    correctId: '8',
  },
];

export function ColorsNumbersGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: ColorsNumbersGameProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const item = LEVELS[level - 1];

  function selectLevel(target: number) {
    setLevel(target);
    setMistakes(0);
    setWon(false);
    setWrongId('');
  }

  function choose(optionId: string) {
    if (won) return;
    if (optionId !== item.correctId) {
      playError();
      setWrongId(optionId);
      setMistakes((m) => m + 1);
      return;
    }

    setWon(true);
    setWrongId('');
    playLevelUp();
    const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
    onLevelComplete(level, stars, level * 90 + Math.max(20, 80 - mistakes * 25));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            {isEn ? `Colors & Numbers · Level ${level}/${totalLevels}` : `Colores y Números · Nivel ${level}/${totalLevels}`}
          </h3>
          <p className="text-sm text-slate-300">{isEn ? item.promptEn : item.promptEs}</p>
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
                onClick={() => selectLevel(lvl)}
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

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 text-center shadow-xl">
        <div className="mx-auto mb-6 inline-flex min-h-24 items-center justify-center rounded-2xl border border-white/10 bg-[#091913] px-8 py-4 text-3xl font-bold tracking-wider text-white sm:text-4xl">
          {item.visual}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {item.options.map((opt) => {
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
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
