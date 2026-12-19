'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { playError, playLevelUp, playTap } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface WordChallenge {
  mode: 'word' | 'sentence';
  avatar: string;
  avatarName: string;
  hintEs: string;
  hintEn: string;
  tokensEs: string[];
  tokensEn: string[];
}

const LEVELS: WordChallenge[] = [
  { mode: 'word', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Brilla en el cielo del bosque', hintEn: 'Shines in the forest sky', tokensEs: ['S', 'O', 'L'], tokensEn: ['S', 'U', 'N'] },
  { mode: 'word', avatar: '/images/characters/avatars/lulu.webp', avatarName: 'Lulú', hintEs: 'Cae suave en invierno', hintEn: 'Falls softly in winter', tokensEs: ['N', 'I', 'E', 'V', 'E'], tokensEn: ['S', 'N', 'O', 'W'] },
  { mode: 'word', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Lo usa Curileta para no perderse', hintEn: 'Curileta uses it to find the way', tokensEs: ['M', 'A', 'P', 'A'], tokensEn: ['M', 'A', 'P'] },
  { mode: 'word', avatar: '/images/characters/avatars/pez-volador.webp', avatarName: 'Glub', hintEs: 'Donde nadan los peces voladores', hintEn: 'Where flying fish swim', tokensEs: ['M', 'A', 'R'], tokensEn: ['S', 'E', 'A'] },
  { mode: 'word', avatar: '/images/characters/avatars/bao.webp', avatarName: 'Bao', hintEs: 'Ilumina la noche junto a la luna', hintEn: 'Lights up the night sky', tokensEs: ['E', 'S', 'T', 'R', 'E', 'L', 'L', 'A'], tokensEn: ['S', 'T', 'A', 'R'] },
  { mode: 'word', avatar: '/images/characters/avatars/quetzal.webp', avatarName: 'Quetzal', hintEs: 'Hogar mágico de la expedición', hintEn: 'Magical home of the expedition', tokensEs: ['B', 'O', 'S', 'Q', 'U', 'E'], tokensEn: ['F', 'O', 'R', 'E', 'S', 'T'] },
  { mode: 'word', avatar: '/images/characters/avatars/pompon.webp', avatarName: 'Pompón', hintEs: 'El mejor amigo de Curileta', hintEn: 'Curileta’s best friend', tokensEs: ['P', 'O', 'M', 'P', 'O', 'N'], tokensEn: ['P', 'O', 'M', 'P', 'O', 'N'] },
  { mode: 'word', avatar: '/images/characters/avatars/lola.webp', avatarName: 'Lola', hintEs: 'Tiene siete colores tras la lluvia', hintEn: 'Seven colors after the rain', tokensEs: ['A', 'R', 'C', 'O', 'I', 'R', 'I', 'S'], tokensEn: ['R', 'A', 'I', 'N', 'B', 'O', 'W'] },
  { mode: 'word', avatar: '/images/characters/avatars/gino.webp', avatarName: 'Gino', hintEs: 'Señala siempre hacia el norte', hintEn: 'Always points north', tokensEs: ['B', 'R', 'U', 'J', 'U', 'L', 'A'], tokensEn: ['C', 'O', 'M', 'P', 'A', 'S', 'S'] },
  { mode: 'word', avatar: '/images/characters/avatars/emi.webp', avatarName: 'Emi', hintEs: 'Viaja dentro de un sobre con sello', hintEn: 'Travels inside an envelope', tokensEs: ['C', 'A', 'R', 'T', 'A'], tokensEn: ['L', 'E', 'T', 'T', 'E', 'R'] },
  { mode: 'word', avatar: '/images/characters/avatars/cobaya.webp', avatarName: 'Cobaya', hintEs: 'Lleva cuadernos y lápices en la espalda', hintEn: 'Carries notebooks on your back', tokensEs: ['M', 'O', 'C', 'H', 'I', 'L', 'A'], tokensEn: ['B', 'A', 'C', 'K', 'P', 'A', 'C', 'K'] },
  { mode: 'word', avatar: '/images/characters/avatars/zipi-bot.webp', avatarName: 'Zipi-Bot', hintEs: 'Nuestro gran viaje por el planeta', hintEn: 'Our big trip around the world', tokensEs: ['A', 'V', 'E', 'N', 'T', 'U', 'R', 'A'], tokensEn: ['A', 'D', 'V', 'E', 'N', 'T', 'U', 'R', 'E'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Ordena la frase sobre Curileta', hintEn: 'Order the sentence about Curileta', tokensEs: ['Curileta', 'explora', 'el', 'mundo'], tokensEn: ['Curileta', 'explores', 'the', 'world'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/pompon.webp', avatarName: 'Pompón', hintEs: 'Ordena la frase sobre Pompón', hintEn: 'Order the sentence about Pompón', tokensEs: ['Pompón', 'lee', 'una', 'carta'], tokensEn: ['Pompón', 'reads', 'a', 'letter'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/bao.webp', avatarName: 'Bao', hintEs: 'Ordena la frase de la aventura', hintEn: 'Order the adventure sentence', tokensEs: ['La', 'brújula', 'guía', 'nuestro', 'viaje'], tokensEn: ['The', 'compass', 'guides', 'our', 'journey'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/emi.webp', avatarName: 'Emi', hintEs: 'Ordena el mensaje del atlas', hintEn: 'Order the atlas message', tokensEs: ['Cada', 'lugar', 'guarda', 'una', 'historia'], tokensEn: ['Every', 'place', 'holds', 'a', 'story'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/quetzal.webp', avatarName: 'Quetzal', hintEs: 'Ordena la pista de la selva', hintEn: 'Order the jungle clue', tokensEs: ['Quetzal', 'vuela', 'sobre', 'la', 'selva'], tokensEn: ['Quetzal', 'flies', 'above', 'the', 'jungle'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/lulu.webp', avatarName: 'Lulú', hintEs: 'Ordena el recuerdo de invierno', hintEn: 'Order the winter memory', tokensEs: ['Luces', 'verdes', 'bailan', 'en', 'Islandia'], tokensEn: ['Green', 'lights', 'dance', 'in', 'Iceland'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/lola.webp', avatarName: 'Lola', hintEs: 'Ordena la frase del bosque', hintEn: 'Order the forest sentence', tokensEs: ['Los', 'amigos', 'comparten', 'su', 'merienda'], tokensEn: ['The', 'friends', 'share', 'their', 'snack'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/gino.webp', avatarName: 'Gino', hintEs: 'Ordena la frase del mar', hintEn: 'Order the sea sentence', tokensEs: ['Pequeños', 'barcos', 'cruzan', 'el', 'océano'], tokensEn: ['Little', 'boats', 'cross', 'the', 'ocean'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/basset.webp', avatarName: 'Basset', hintEs: 'Ordena la frase del cuaderno', hintEn: 'Order the notebook sentence', tokensEs: ['Dibujamos', 'sellos', 'de', 'cada', 'país', 'nuevo'], tokensEn: ['We', 'draw', 'stamps', 'from', 'every', 'country'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/joey.webp', avatarName: 'Joey', hintEs: 'Ordena la frase de la costa', hintEn: 'Order the coast sentence', tokensEs: ['Los', 'canguros', 'saltan', 'bajo', 'el', 'sol'], tokensEn: ['Kangaroos', 'hop', 'under', 'the', 'bright', 'sun'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/zipi-bot.webp', avatarName: 'Zipi-Bot', hintEs: 'Reto difícil: ordena la frase completa', hintEn: 'Hard challenge: order the full sentence', tokensEs: ['Zipi-Bot', 'guarda', 'mapas', 'secretos', 'en', 'su', 'mochila', 'azul'], tokensEn: ['Zipi-Bot', 'keeps', 'secret', 'maps', 'inside', 'his', 'blue', 'backpack'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Desafío final: la gran lección de Curileta', hintEn: 'Final challenge: Curileta’s big lesson', tokensEs: ['Después', 'de', 'recorrer', 'el', 'mundo', 'el', 'mayor', 'tesoro', 'es', 'volver'], tokensEn: ['After', 'traveling', 'across', 'the', 'world', 'the', 'greatest', 'treasure', 'is', 'home'] },
];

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
}: GameComponentProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [won, setWon] = useState(false);

  const challenge = LEVELS[level - 1]!;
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
    session.resetSession();
  }, [session]);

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
          {LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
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
