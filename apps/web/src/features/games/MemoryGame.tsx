'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed, shuffleWithRng } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { playError, playLevelUp, playSparkle, playTap } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GAME_MAX_LEVELS } from './gameProgress';

const TOTAL_LEVELS = GAME_MAX_LEVELS['memory'];

const CHARACTER_POOL = [
  { id: 'curileta', name: 'Curileta', src: '/images/characters/avatars/curileta.webp' },
  { id: 'pompon', name: 'Pompón', src: '/images/characters/avatars/pompon.webp' },
  { id: 'bao', name: 'Bao', src: '/images/characters/avatars/bao.webp' },
  { id: 'emi', name: 'Emi', src: '/images/characters/avatars/emi.webp' },
  { id: 'quetzal', name: 'Quetzal', src: '/images/characters/avatars/quetzal.webp' },
  { id: 'lulu', name: 'Lulú', src: '/images/characters/avatars/lulu.webp' },
  { id: 'lola', name: 'Lola', src: '/images/characters/avatars/lola.webp' },
  { id: 'gino', name: 'Gino', src: '/images/characters/avatars/gino.webp' },
  { id: 'basset', name: 'Basset', src: '/images/characters/avatars/basset.webp' },
  { id: 'zipi-bot', name: 'Zipi-Bot', src: '/images/characters/avatars/zipi-bot.webp' },
];

function getPairCount(level: number): number {
  if (level <= 2) return 2;
  if (level <= 5) return 3;
  if (level <= 8) return 4;
  if (level <= 11) return 5;
  if (level <= 14) return 6;
  if (level <= 16) return 8;
  if (level === 17) return 9;
  return 10;
}

interface CardItem {
  uid: number;
  charId: string;
  name: string;
  src: string;
}

function buildDeck(level: number, deckSeed: number): CardItem[] {
  const pairs = getPairCount(level);
  const rng = createSeededRandom(deckSeed);
  const chosen = shuffleWithRng(CHARACTER_POOL, rng).slice(0, pairs);
  const deck: CardItem[] = [];
  chosen.forEach((char, idx) => {
    deck.push({ uid: idx * 2, charId: char.id, name: char.name, src: char.src });
    deck.push({ uid: idx * 2 + 1, charId: char.id, name: char.name, src: char.src });
  });
  return shuffleWithRng(deck, rng);
}

export function MemoryGame({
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
  const deckSeed = seed ?? hashStringToSeed(`memory:${level}:${difficulty}:${attempt}`);
  const [deck, setDeck] = useState<CardItem[]>(() => buildDeck(Math.min(initialLevel, TOTAL_LEVELS), deckSeed));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const session = useGameSession({
    level,
    difficulty,
    paused,
    baseTimeSeconds: 40 + getPairCount(level) * 8,
    supportsTimer: true,
    supportsLives: difficulty !== 'explorer',
    finished: won,
    onLevelComplete,
    onLevelFail,
    onHudUpdate,
  });

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPendingTimeout(), [clearPendingTimeout]);

  const isHardFinal = level >= TOTAL_LEVELS - 1;
  const maxMoves = isHardFinal ? getPairCount(level) * 3 : 999;

  const startLevel = useCallback((lvl: number) => {
    clearPendingTimeout();
    const nextAttempt = attempt + 1;
    const nextSeed = seed ?? hashStringToSeed(`memory:${lvl}:${difficulty}:${nextAttempt}`);
    setAttempt(nextAttempt);
    setLevel(lvl);
    setDeck(buildDeck(lvl, nextSeed));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
    session.resetSession();
  }, [attempt, clearPendingTimeout, difficulty, seed, session]);

  const flipCard = useCallback(
    (idx: number) => {
      if (locked || won || paused) return;
      const card = deck[idx];
      if (!card || flipped.includes(idx) || matched.includes(card.charId)) return;

      playTap();
      const nextFlipped = [...flipped, idx];
      setFlipped(nextFlipped);

      if (nextFlipped.length === 2) {
        const nextMoves = moves + 1;
        setMoves(nextMoves);
        const [firstIdx, secondIdx] = nextFlipped;
        const firstCard = deck[firstIdx];
        const secondCard = deck[secondIdx];

        if (firstCard.charId === secondCard.charId) {
          playSparkle();
          const nextMatched = [...matched, firstCard.charId];
          setMatched(nextMatched);
          setFlipped([]);

          if (nextMatched.length === getPairCount(level)) {
            setWon(true);
            playLevelUp();
            session.finishLevel({
              basePoints: 110,
              bonusObjectives: Math.max(0, getPairCount(level) * 2 - nextMoves),
              bonusCompleted: nextMoves <= getPairCount(level) + 3,
            });
          }
        } else {
          setLocked(true);
          clearPendingTimeout();
          timeoutRef.current = window.setTimeout(() => {
            timeoutRef.current = null;
            playError();
            setFlipped([]);
            setLocked(false);
            const result = session.recordMistake({ costLife: difficulty !== 'explorer' });
            if (!result.failed && isHardFinal && nextMoves >= maxMoves) {
              startLevel(level);
            }
          }, isHardFinal ? 520 : 800);
        }
      }
    },
    [locked, won, paused, deck, flipped, matched, moves, level, session, clearPendingTimeout, isHardFinal, difficulty, maxMoves, startLevel],
  );

  useEffect(() => {
    if (paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'r') startLevel(level);
      else if (e.key === 'Enter' && won && level < TOTAL_LEVELS) startLevel(level + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [level, won, startLevel, paused]);

  const colsClass = deck.length <= 6 ? 'grid-cols-3' : deck.length <= 12 ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-5';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Forest Memory · Level ${level}` : `Parejas del Bosque · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Find all matching friend pairs!' : '¡Encuentra todas las parejas de amigos iguales!'}
            {isHardFinal && (
              <span className="ml-2 font-bold text-amber-300">
                {isEn ? `(Max ${maxMoves} moves!)` : `(¡Máximo ${maxMoves} intentos!)`}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: Math.min(unlockedLevel, TOTAL_LEVELS) }, (_, i) => i + 1).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => startLevel(lvl)}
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
          { visual: '🃏', labelEs: 'Toca dos cartas para darles la vuelta.', labelEn: 'Tap two cards to flip them over.' },
          { visual: '🦎🦎', labelEs: 'Si sale el mismo amigo de Curileta, ¡se quedan abiertas!', labelEn: 'If they match, the pair stays face up!' },
          { visual: '🏆', labelEs: 'Encuentra todas las parejas con pocos intentos.', labelEn: 'Match every pair in as few moves as you can.' },
        ]}
        parentGuide={{
          ageEs: '3 a 10 años.',
          ageEn: 'Ages 3 to 10.',
          skillEs: 'Memoria visual a corto plazo, atención y concentración.',
          skillEn: 'Short-term visual memory, focus, and attention.',
          tipEs: 'Para los más peques, di en voz alta el nombre del personaje al girar cada carta para ayudarles a recordarlo.',
          tipEn: 'For younger kids, say each friend’s name aloud when flipping a card to help them remember where it is.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-5 sm:p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between text-xs font-bold text-slate-300">
          <span>{isEn ? 'Pairs' : 'Parejas'}: {matched.length}/{getPairCount(level)}</span>
          <span>{isEn ? 'Moves' : 'Intentos'}: {moves}{isHardFinal ? `/${maxMoves}` : ''}</span>
        </div>

        <div className={`mx-auto grid max-w-2xl gap-3 ${colsClass}`}>
          {deck.map((card, idx) => {
            const isOpen = flipped.includes(idx) || matched.includes(card.charId);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => flipCard(idx)}
                aria-label={isOpen ? card.name : isEn ? 'Hidden card' : 'Carta oculta'}
                className={`relative aspect-square overflow-hidden rounded-2xl border-2 transition-all duration-300 active:scale-95 ${
                  matched.includes(card.charId)
                    ? 'border-amber-400 bg-amber-400/15 shadow-lg'
                    : isOpen
                      ? 'border-emerald-400 bg-[#143628]'
                      : 'border-white/15 bg-[#193b2d] hover:border-emerald-400/50 hover:bg-[#1f4736]'
                }`}
              >
                {isOpen ? (
                  <Image src={card.src} alt={card.name} fill sizes="120px" className="object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-2xl sm:text-3xl">🌿</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => startLevel(level)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Restart (R)' : 'Reiniciar (R)'}
          </button>

          {won && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'All pairs matched!' : '¡Todas las parejas encontradas!'}
              </span>
              {level < TOTAL_LEVELS && (
                <button
                  type="button"
                  onClick={() => startLevel(level + 1)}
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
