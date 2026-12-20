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

const TOTAL_LEVELS = GAME_MAX_LEVELS['shadows'];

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

function CharacterSilhouette({ id, label }: { id: string; label: string }) {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full p-2" role="img" aria-label={label}>
      <g fill="#0c2018">
        {id === 'pompon' && (
          <>
            <ellipse cx="43" cy="28" rx="10" ry="24" transform="rotate(-10 43 28)" />
            <ellipse cx="77" cy="28" rx="10" ry="24" transform="rotate(10 77 28)" />
            <circle cx="60" cy="64" r="24" />
            <path d="M36 92 C36 78 84 78 84 92 L84 110 L36 110 Z" />
          </>
        )}
        {id === 'curileta' && (
          <>
            <path d="M32 34 Q60 16 88 34 L82 44 L38 44 Z" />
            <circle cx="46" cy="50" r="9" />
            <circle cx="74" cy="50" r="9" />
            <ellipse cx="60" cy="66" rx="22" ry="18" />
            <path d="M40 84 C40 74 80 74 80 84 L82 110 L38 110 Z" />
            <path d="M80 96 Q104 94 102 74 Q94 84 80 86 Z" />
          </>
        )}
        {id === 'quetzal' && (
          <>
            <path d="M48 16 Q60 6 72 18 L66 32 L54 32 Z" />
            <circle cx="60" cy="46" r="18" />
            <polygon points="75,44 92,48 75,54" />
            <ellipse cx="58" cy="76" rx="18" ry="22" />
            <path d="M46 94 L32 116 L46 112 L56 116 L60 96 Z" />
          </>
        )}
        {id === 'bao' && (
          <>
            <circle cx="36" cy="34" r="12" />
            <circle cx="84" cy="34" r="12" />
            <circle cx="60" cy="58" r="26" />
            <path d="M32 94 C32 76 88 76 88 94 L88 112 L32 112 Z" />
          </>
        )}
        {id === 'lulu' && (
          <>
            <polygon points="34,26 48,38 34,46" />
            <polygon points="86,26 72,38 86,46" />
            <ellipse cx="60" cy="62" rx="24" ry="28" />
            <path d="M36 74 Q60 96 84 74 L84 108 L36 108 Z" />
          </>
        )}
        {id === 'emi' && (
          <>
            <circle cx="60" cy="48" r="20" />
            <polygon points="76,46 94,50 76,56" />
            <path d="M38 66 Q22 76 34 88 L46 82 Z" />
            <path d="M82 66 Q98 76 86 88 L74 82 Z" />
            <ellipse cx="60" cy="82" rx="20" ry="24" />
          </>
        )}
        {id === 'lola' && (
          <>
            <polygon points="36,44 42,20 54,38" />
            <polygon points="84,44 78,20 66,38" />
            <circle cx="60" cy="58" r="23" />
            <path d="M38 90 C38 76 82 76 82 90 L84 110 L36 110 Z" />
            <path d="M80 96 Q106 80 98 62 Q90 76 80 86 Z" />
          </>
        )}
        {id === 'gino' && (
          <>
            <path d="M40 36 L60 18 L80 36 Z" />
            <circle cx="60" cy="58" r="22" />
            <ellipse cx="60" cy="92" rx="24" ry="20" />
          </>
        )}
        {id === 'basset' && (
          <>
            <ellipse cx="30" cy="64" rx="11" ry="26" transform="rotate(8 30 64)" />
            <ellipse cx="90" cy="64" rx="11" ry="26" transform="rotate(-8 90 64)" />
            <circle cx="60" cy="52" r="22" />
            <ellipse cx="60" cy="64" rx="16" ry="12" />
            <path d="M38 90 C38 76 82 76 82 90 L82 110 L38 110 Z" />
          </>
        )}
        {id === 'canguro-mama' && (
          <>
            <ellipse cx="45" cy="28" rx="8" ry="20" transform="rotate(-14 45 28)" />
            <ellipse cx="75" cy="28" rx="8" ry="20" transform="rotate(14 75 28)" />
            <ellipse cx="60" cy="54" rx="18" ry="22" />
            <path d="M36 92 C36 74 84 74 84 92 L86 112 L34 112 Z" />
            <path d="M82 98 Q108 98 106 78 Q94 86 82 88 Z" />
          </>
        )}
        {id === 'ornitorrinco' && (
          <>
            <circle cx="56" cy="50" r="21" />
            <ellipse cx="86" cy="54" rx="18" ry="9" />
            <ellipse cx="56" cy="86" rx="24" ry="22" />
            <ellipse cx="26" cy="94" rx="14" ry="8" />
          </>
        )}
        {id === 'zipi-bot' && (
          <>
            <rect x="57" y="12" width="6" height="16" rx="3" />
            <circle cx="60" cy="12" r="6" />
            <rect x="34" y="28" width="52" height="40" rx="12" />
            <rect x="26" y="42" width="8" height="16" rx="4" />
            <rect x="86" y="42" width="8" height="16" rx="4" />
            <rect x="38" y="72" width="44" height="36" rx="10" />
          </>
        )}
      </g>
    </svg>
  );
}

function getShadowRound(level: number, seed: number) {
  const rng = createSeededRandom(seed);
  const shuffledCast = shuffleWithRng(CAST, rng);
  const target = shuffledCast[0]!;
  const optCount = level >= TOTAL_LEVELS - 1 ? 6 : level >= 10 ? 4 : 3;
  const others = shuffledCast.slice(1, optCount);
  const options = shuffleWithRng([target, ...others], rng);

  return { target, options };
}

export function ShadowsGame({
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

  const roundSeed = seed ?? hashStringToSeed(`shadows:${level}:${difficulty}:${attempt}`);
  const round = useMemo(() => getShadowRound(level, roundSeed), [level, roundSeed]);
  const options = useMemo(
    () => trimHintOptions(round.options, (opt) => opt.id === round.target.id, difficulty),
    [difficulty, round.options, round.target.id],
  );
  const isHardFinal = level >= TOTAL_LEVELS - 1;

  const session = useGameSession({
    level,
    difficulty,
    paused,
    baseTimeSeconds: 40,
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
      if (id !== round.target.id) {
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
    [won, paused, round.target.id, session],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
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
        guideSeen={guideSeen}
        onGuideSeen={onGuideSeen}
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
        <div className="mx-auto mb-7 flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-4 border-amber-400/60 bg-[#e6efe3] p-2 shadow-inner sm:h-44 sm:w-44">
          <div className={`relative h-full w-full overflow-hidden rounded-full transition-transform duration-500 ${isHardFinal && !won ? 'rotate-12 scale-90' : ''}`}>
            {won ? (
              <Image
                src={round.target.src}
                alt={round.target.name}
                fill
                sizes="176px"
                className="object-cover"
              />
            ) : (
              <CharacterSilhouette
                id={round.target.id}
                label={isEn ? 'Mystery shadow' : 'Sombra misteriosa'}
              />
            )}
          </div>
        </div>

        <div className={`mx-auto grid max-w-2xl gap-3.5 ${options.length === 6 ? 'grid-cols-2 sm:grid-cols-3' : options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {options.map((opt, idx) => {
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
