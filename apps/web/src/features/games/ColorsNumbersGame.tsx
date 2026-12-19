'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { playError, playLevelUp } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface Challenge {
  kind: 'color' | 'number';
  avatar: string;
  avatarName: string;
  promptEs: string;
  promptEn: string;
  visual: string;
  options: Array<{ id: string; labelEs: string; labelEn: string; swatch?: string }>;
  correctId: string;
}

const LEVELS: Challenge[] = [
  {
    kind: 'color',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    promptEs: '¿De qué color es nuestra exploradora Curileta?',
    promptEn: 'What color is our explorer Curileta?',
    visual: '🎨 Curileta',
    options: [
      { id: 'green', labelEs: 'Verde', labelEn: 'Green', swatch: '#22C55E' },
      { id: 'purple', labelEs: 'Morado', labelEn: 'Purple', swatch: '#A855F7' },
      { id: 'blue', labelEs: 'Azul', labelEn: 'Blue', swatch: '#3B82F6' },
    ],
    correctId: 'green',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/pompon.webp',
    avatarName: 'Pompón',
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
    avatar: '/images/characters/avatars/pez-volador.webp',
    avatarName: 'Glub',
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
    avatar: '/images/characters/avatars/lola.webp',
    avatarName: 'Lola',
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
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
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
    avatar: '/images/characters/avatars/quetzal.webp',
    avatarName: 'Quetzal',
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
    avatar: '/images/characters/avatars/pompon.webp',
    avatarName: 'Pompón',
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
    avatar: '/images/characters/avatars/zipi-bot.webp',
    avatarName: 'Zipi-Bot',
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
  {
    kind: 'color',
    avatar: '/images/characters/avatars/bao.webp',
    avatarName: 'Bao',
    promptEs: 'Si mezclamos Rojo + Azul, ¿qué color aparece?',
    promptEn: 'If we mix Red + Blue, what color appears?',
    visual: '🔴 + 🔵 = ?',
    options: [
      { id: 'purple', labelEs: 'Morado', labelEn: 'Purple', swatch: '#A855F7' },
      { id: 'orange', labelEs: 'Naranja', labelEn: 'Orange', swatch: '#F97316' },
      { id: 'yellow', labelEs: 'Amarillo', labelEn: 'Yellow', swatch: '#FACC15' },
    ],
    correctId: 'purple',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/lulu.webp',
    avatarName: 'Lulú',
    promptEs: 'Si mezclamos Blanco + Negro, ¿qué color sale?',
    promptEn: 'If we mix White + Black, what color do we get?',
    visual: '⚪ + ⚫ = ?',
    options: [
      { id: 'gray', labelEs: 'Gris', labelEn: 'Gray', swatch: '#94A3B8' },
      { id: 'pink', labelEs: 'Rosa', labelEn: 'Pink', swatch: '#F472B6' },
      { id: 'green', labelEs: 'Verde', labelEn: 'Green', swatch: '#22C55E' },
    ],
    correctId: 'gray',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/emi.webp',
    avatarName: 'Emi',
    promptEs: 'Emi tiene 6 flores y regala 2. ¿Cuántas le quedan?',
    promptEn: 'Emi has 6 flowers and gives away 2. How many left?',
    visual: '🌸 6 - 2 = ?',
    options: [
      { id: '3', labelEs: '3', labelEn: '3' },
      { id: '4', labelEs: '4', labelEn: '4' },
      { id: '5', labelEs: '5', labelEn: '5' },
    ],
    correctId: '4',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/gino.webp',
    avatarName: 'Gino',
    promptEs: '¿Qué color es el cielo despejado al mediodía?',
    promptEn: 'What color is a clear midday sky?',
    visual: '☀️ ☁️ ?',
    options: [
      { id: 'blue', labelEs: 'Azul', labelEn: 'Blue', swatch: '#3B82F6' },
      { id: 'brown', labelEs: 'Marrón', labelEn: 'Brown', swatch: '#92400E' },
      { id: 'red', labelEs: 'Rojo', labelEn: 'Red', swatch: '#EF4444' },
    ],
    correctId: 'blue',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/cobaya.webp',
    avatarName: 'Cobaya',
    promptEs: 'Cuenta las bellotas: 5 en una rama y 4 en otra',
    promptEn: 'Count the acorns: 5 on one branch and 4 on another',
    visual: '🌰 5 + 4 = ?',
    options: [
      { id: '8', labelEs: '8', labelEn: '8' },
      { id: '9', labelEs: '9', labelEn: '9' },
      { id: '10', labelEs: '10', labelEn: '10' },
    ],
    correctId: '9',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/kiki.webp',
    avatarName: 'Kiki',
    promptEs: 'Si mezclamos Azul + Blanco, ¿qué tono conseguimos?',
    promptEn: 'If we mix Blue + White, what shade do we get?',
    visual: '🔵 + ⚪ = ?',
    options: [
      { id: 'sky', labelEs: 'Azul celeste', labelEn: 'Sky blue', swatch: '#38BDF8' },
      { id: 'purple', labelEs: 'Morado', labelEn: 'Purple', swatch: '#A855F7' },
      { id: 'orange', labelEs: 'Naranja', labelEn: 'Orange', swatch: '#F97316' },
    ],
    correctId: 'sky',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/basset.webp',
    avatarName: 'Basset',
    promptEs: 'Había 10 galletas y Basset comió 3. ¿Cuántas quedan?',
    promptEn: 'There were 10 cookies and Basset ate 3. How many left?',
    visual: '🍪 10 - 3 = ?',
    options: [
      { id: '6', labelEs: '6', labelEn: '6' },
      { id: '7', labelEs: '7', labelEn: '7' },
      { id: '8', labelEs: '8', labelEn: '8' },
    ],
    correctId: '7',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/joey.webp',
    avatarName: 'Joey',
    promptEs: '¿Qué color sale de mezclar Rojo + Azul + Amarillo en partes iguales?',
    promptEn: 'What color comes from mixing Red + Blue + Yellow equally?',
    visual: '🔴 + 🔵 + 🟡 = ?',
    options: [
      { id: 'brown', labelEs: 'Marrón', labelEn: 'Brown', swatch: '#92400E' },
      { id: 'pink', labelEs: 'Rosa', labelEn: 'Pink', swatch: '#F472B6' },
      { id: 'cyan', labelEs: 'Turquesa', labelEn: 'Turquoise', swatch: '#06B6D4' },
    ],
    correctId: 'brown',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    promptEs: 'Curileta junta 6 sellos de Europa y 6 de Asia. ¿Cuántos tiene?',
    promptEn: 'Curileta collects 6 Europe stamps and 6 Asia stamps. Total?',
    visual: '📮 6 + 6 = ?',
    options: [
      { id: '11', labelEs: '11', labelEn: '11' },
      { id: '12', labelEs: '12', labelEn: '12' },
      { id: '14', labelEs: '14', labelEn: '14' },
    ],
    correctId: '12',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/ornitorrinco.webp',
    avatarName: 'Orni',
    promptEs: '¿Qué dos colores necesitas mezclar para pintar hierba verde?',
    promptEn: 'Which two colors do you mix to paint green grass?',
    visual: '? + ? = 🟢',
    options: [
      { id: 'by', labelEs: 'Azul y Amarillo', labelEn: 'Blue and Yellow', swatch: '#22C55E' },
      { id: 'rb', labelEs: 'Rojo y Azul', labelEn: 'Red and Blue', swatch: '#A855F7' },
      { id: 'ry', labelEs: 'Rojo y Amarillo', labelEn: 'Red and Yellow', swatch: '#F97316' },
    ],
    correctId: 'by',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/pompon.webp',
    avatarName: 'Pompón',
    promptEs: 'Tres cajas tienen 4 manzanas cada una. ¿Cuántas manzanas hay?',
    promptEn: 'Three boxes have 4 apples each. How many apples in total?',
    visual: '🍎 4 + 4 + 4 = ?',
    options: [
      { id: '10', labelEs: '10', labelEn: '10' },
      { id: '12', labelEs: '12', labelEn: '12' },
      { id: '16', labelEs: '16', labelEn: '16' },
    ],
    correctId: '12',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/quetzal.webp',
    avatarName: 'Quetzal',
    promptEs: '¿Qué color obtienes al mezclar Amarillo + Naranja + Rojo?',
    promptEn: 'What shade comes from mixing Yellow + Orange + Red?',
    visual: '🟡 + 🟠 + 🔴 = ?',
    options: [
      { id: 'coral', labelEs: 'Rojo coral cálido', labelEn: 'Warm coral red', swatch: '#FB7185' },
      { id: 'indigo', labelEs: 'Índigo oscuro', labelEn: 'Dark indigo', swatch: '#4338CA' },
      { id: 'mint', labelEs: 'Menta fría', labelEn: 'Cool mint', swatch: '#6EE7B7' },
    ],
    correctId: 'coral',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/canguro-mama.webp',
    avatarName: 'Canguro',
    promptEs: 'Tenías 15 estrellas, ganaste 5 y gastaste 6. ¿Cuántas quedan?',
    promptEn: 'You had 15 stars, won 5 and spent 6. How many left?',
    visual: '⭐ 15 + 5 - 6 = ?',
    options: [
      { id: '12', labelEs: '12', labelEn: '12' },
      { id: '14', labelEs: '14', labelEn: '14' },
      { id: '16', labelEs: '16', labelEn: '16' },
    ],
    correctId: '14',
  },
  {
    kind: 'color',
    avatar: '/images/characters/avatars/zipi-bot.webp',
    avatarName: 'Zipi-Bot',
    promptEs: 'Reto difícil: ¿qué mezcla da el color Turquesa del océano?',
    promptEn: 'Hard challenge: which mix makes ocean Turquoise?',
    visual: '🎨 ? = 🩵',
    options: [
      { id: 'turq', labelEs: 'Azul + Verde + Blanco', labelEn: 'Blue + Green + White', swatch: '#2DD4BF' },
      { id: 'red', labelEs: 'Rojo + Blanco + Negro', labelEn: 'Red + White + Black', swatch: '#9CA3AF' },
      { id: 'yel', labelEs: 'Amarillo + Rojo + Negro', labelEn: 'Yellow + Red + Black', swatch: '#92400E' },
    ],
    correctId: 'turq',
  },
  {
    kind: 'number',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    promptEs: 'Desafío final: 4 amigos tienen 5 cartas cada uno y envían 3. ¿Cuántas quedan?',
    promptEn: 'Final challenge: 4 friends have 5 letters each and send 3. How many left?',
    visual: '✉️ (4 × 5) - 3 = ?',
    options: [
      { id: '15', labelEs: '15', labelEn: '15' },
      { id: '17', labelEs: '17', labelEn: '17' },
      { id: '19', labelEs: '19', labelEn: '19' },
    ],
    correctId: '17',
  },
];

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
}: GameComponentProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const item = LEVELS[level - 1]!;
  const shuffledOptions = useMemo(() => {
    const rng = createSeededRandom(seed ?? hashStringToSeed(`colors:${level}:${difficulty}:${attempt}`));
    return shuffleWithRng(item.options, rng);
  }, [attempt, difficulty, item.options, level, seed]);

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
    session.resetSession();
  }, [session]);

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
          {LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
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
