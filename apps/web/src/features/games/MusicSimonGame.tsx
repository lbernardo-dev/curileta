'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { createSeededRandom, hashStringToSeed } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { playError, playLevelUp, playNote } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GAME_MAX_LEVELS } from './gameProgress';

const TOTAL_LEVELS = GAME_MAX_LEVELS['music'];

const PADS = [
  { id: 0, name: 'Curileta', src: '/images/characters/avatars/curileta.webp', freq: 523.25, color: 'border-emerald-400 bg-emerald-500/20', active: 'bg-emerald-400 scale-105 ring-4 ring-emerald-300' },
  { id: 1, name: 'Pompón', src: '/images/characters/avatars/pompon.webp', freq: 659.25, color: 'border-amber-400 bg-amber-500/20', active: 'bg-amber-400 scale-105 ring-4 ring-amber-300' },
  { id: 2, name: 'Quetzal', src: '/images/characters/avatars/quetzal.webp', freq: 783.99, color: 'border-sky-400 bg-sky-500/20', active: 'bg-sky-400 scale-105 ring-4 ring-sky-300' },
  { id: 3, name: 'Lulú', src: '/images/characters/avatars/lulu.webp', freq: 1046.5, color: 'border-rose-400 bg-rose-500/20', active: 'bg-rose-400 scale-105 ring-4 ring-rose-300' },
];

function buildSequence(level: number, seqSeed: number): number[] {
  const len = level >= TOTAL_LEVELS - 1 ? 8 + (level - 16) * 2 : Math.min(8, 2 + Math.floor((level - 1) / 2));
  const rng = createSeededRandom(seqSeed);
  const seq: number[] = [];
  for (let i = 0; i < len; i++) {
    seq.push(Math.floor(rng() * 4));
  }
  return seq;
}

export function MusicSimonGame({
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
  const seqSeed = seed ?? hashStringToSeed(`music:${level}:${difficulty}:${attempt}`);
  const [sequence, setSequence] = useState<number[]>(() => buildSequence(Math.min(initialLevel, TOTAL_LEVELS), seqSeed));
  const [phase, setPhase] = useState<'ready' | 'showing' | 'input' | 'won'>('ready');
  const [activePad, setActivePad] = useState<number | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const timersRef = useRef<number[]>([]);

  const session = useGameSession({
    level,
    difficulty,
    paused,
    supportsTimer: false,
    supportsLives: true,
    finished: phase === 'won',
    onLevelComplete,
    onLevelFail,
    onHudUpdate,
  });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const playSequence = useCallback(
    (seq: number[], lvl: number) => {
      clearTimers();
      setPhase('showing');
      setStepIdx(0);
      const baseStepMs = lvl >= TOTAL_LEVELS - 1 ? 360 : 580;
      const stepMs = Math.max(260, Math.round(baseStepMs / session.profile.speedMultiplier));

      seq.forEach((padId, i) => {
        const t1 = window.setTimeout(() => {
          setActivePad(padId);
          playNote(PADS[padId].freq, 0.25);
        }, i * stepMs + 250);
        const t2 = window.setTimeout(() => {
          setActivePad(null);
        }, i * stepMs + stepMs * 0.72 + 250);
        timersRef.current.push(t1, t2);
      });

      const tEnd = window.setTimeout(() => {
        setPhase('input');
      }, seq.length * stepMs + 320);
      timersRef.current.push(tEnd);
    },
    [clearTimers, session.profile.speedMultiplier],
  );

  const startLevel = useCallback(
    (lvl: number) => {
      const nextAttempt = attempt + 1;
      const nextSeed = seed ?? hashStringToSeed(`music:${lvl}:${difficulty}:${nextAttempt}`);
      const seq = buildSequence(lvl, nextSeed);
      setAttempt(nextAttempt);
      setLevel(lvl);
      setSequence(seq);
      session.resetSession();
      playSequence(seq, lvl);
    },
    [attempt, difficulty, playSequence, seed, session],
  );

  const pressPad = useCallback(
    (padId: number) => {
      if (phase !== 'input' || paused) return;
      setActivePad(padId);
      const activeReset = window.setTimeout(() => setActivePad(null), 200);
      timersRef.current.push(activeReset);

      if (padId === sequence[stepIdx]) {
        playNote(PADS[padId].freq, 0.24);
        const nextStep = stepIdx + 1;
        setStepIdx(nextStep);
        if (nextStep === sequence.length) {
          setPhase('won');
          playLevelUp();
          session.finishLevel({
            basePoints: 120,
            bonusObjectives: sequence.length,
            bonusCompleted: session.mistakes === 0,
          });
        }
      } else {
        playError();
        setStepIdx(0);
        const result = session.recordMistake({ costLife: true });
        if (!result.failed) {
          const retry = window.setTimeout(() => playSequence(sequence, level), 500);
          timersRef.current.push(retry);
        }
      }
    },
    [phase, paused, sequence, stepIdx, session, playSequence, level],
  );

  const resumeRef = useRef({ phase, sequence, level });
  useEffect(() => {
    resumeRef.current = { phase, sequence, level };
  }, [phase, sequence, level]);

  useEffect(() => {
    if (paused) {
      clearTimers();
      const resetTimer = window.setTimeout(() => setActivePad(null), 0);
      timersRef.current.push(resetTimer);
      return;
    }
    const snapshot = resumeRef.current;
    if (snapshot.phase === 'showing') {
      playSequence(snapshot.sequence, snapshot.level);
    }
  }, [paused, clearTimers, playSequence]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        pressPad(Number(e.key) - 1);
      } else if (e.key === 'Enter') {
        if (phase === 'ready') startLevel(level);
        else if (phase === 'won' && level < TOTAL_LEVELS) startLevel(level + 1);
      } else if (e.key.toLowerCase() === 'r') {
        startLevel(level);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pressPad, phase, level, startLevel, paused]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Curileta’s Orchestra · Level ${level}` : `Orquesta de Curileta · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? `Watch and listen to the ${sequence.length} notes, then repeat them in order!`
              : `Escucha y mira las ${sequence.length} notas, ¡y repítelas en el mismo orden!`}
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
          { visual: '🎵', labelEs: 'Pulsa «Escuchar melodía» y mira qué amigos brillan.', labelEn: 'Press “Listen” and watch which friends light up.' },
          { visual: '👆🎹', labelEs: 'Toca los mismos amigos (o teclas 1–4) en el mismo orden.', labelEn: 'Tap the same friends (or keys 1–4) in the exact order.' },
          { visual: '🌟', labelEs: '¡Cada nivel añade notas más largas y rápidas!', labelEn: 'Each level adds longer and faster melodies!' },
        ]}
        parentGuide={{
          ageEs: '4 a 12 años.',
          ageEn: 'Ages 4 to 12.',
          skillEs: 'Memoria auditiva y secuencial, ritmo musical y atención.',
          skillEn: 'Auditory and sequential memory, rhythm, and concentration.',
          tipEs: 'Si usan sonido activado, asociar el tono musical con el rostro de cada personaje hace el juego mucho más fácil.',
          tipEn: 'With sound enabled, pairing each musical note with the character’s face makes patterns much easier to recall.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 text-center shadow-xl">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-4">
          {PADS.map((pad, idx) => {
            const isLit = activePad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                onClick={() => pressPad(pad.id)}
                className={`relative flex flex-col items-center justify-center gap-2 rounded-3xl border-2 p-5 transition-all duration-150 active:scale-95 ${
                  isLit ? pad.active : pad.color
                }`}
              >
                <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-white/40">
                  <Image src={pad.src} alt={pad.name} fill sizes="80px" className="object-cover" />
                </div>
                <span className="text-sm font-bold text-white">{pad.name}</span>
                <span className="rounded-full bg-black/30 px-2 py-0.5 font-mono text-[10px] text-white/80">{idx + 1}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {phase === 'ready' && (
            <button
              type="button"
              onClick={() => startLevel(level)}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              {isEn ? 'Listen to melody' : 'Escuchar melodía'}
            </button>
          )}
          {phase === 'showing' && (
            <p className="text-sm font-bold text-amber-300">
              {isEn ? 'Listen carefully…' : 'Escucha con atención…'}
            </p>
          )}
          {phase === 'input' && (
            <p className="text-sm font-bold text-emerald-300">
              {isEn ? `Your turn! (${stepIdx}/${sequence.length})` : `¡Tu turno! (${stepIdx}/${sequence.length})`}
            </p>
          )}
          {phase === 'won' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'Perfect melody!' : '¡Melodía perfecta!'}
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
