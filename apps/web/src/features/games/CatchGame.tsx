'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw, Sparkles } from 'lucide-react';
import { getDifficultyProfile } from './core/difficulty';
import { calculateLevelScore, calculateLevelStars } from './core/scoring';
import { createSeededRandom, hashStringToSeed } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { playError, playLevelUp, playSparkle } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GAME_MAX_LEVELS } from './gameProgress';
import { createHiDpiCanvasSurface } from './core/canvas';

const TOTAL_LEVELS = GAME_MAX_LEVELS['catch'];
const CANVAS_W = 760;
const CANVAS_H = 380;

export function CatchGame({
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
  const profile = useMemo(() => getDifficultyProfile(difficulty), [difficulty]);
  const maxLives = profile.lives;
  const [level, setLevel] = useState(Math.min(initialLevel, TOTAL_LEVELS));
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [caught, setCaught] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const targetCount = level >= TOTAL_LEVELS - 1 ? 14 + level : 6 + level;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const onLevelCompleteRef = useRef(onLevelComplete);
  const onLevelFailRef = useRef(onLevelFail);
  const onHudUpdateRef = useRef(onHudUpdate);
  const rngRef = useRef(createSeededRandom(seed ?? hashStringToSeed(`catch:${initialLevel}:${difficulty}`)));

  useEffect(() => {
    onLevelCompleteRef.current = onLevelComplete;
    onLevelFailRef.current = onLevelFail;
    onHudUpdateRef.current = onHudUpdate;
  }, [onLevelComplete, onLevelFail, onHudUpdate]);

  useEffect(() => {
    onHudUpdateRef.current?.({ lives, maxLives, timeRemainingMs: null });
  }, [lives, maxLives]);

  useEffect(() => {
    const img = new window.Image();
    img.src = '/images/characters/avatars/pompon.webp';
    avatarImgRef.current = img;
  }, []);

  const stateRef = useRef({
    playerX: CANVAS_W / 2,
    moveDir: 0,
    items: [] as Array<{ x: number; y: number; vy: number; kind: 'good' | 'bad'; icon: string; taken?: boolean }>,
    spawnClock: 0,
    score: 0,
    lives: maxLives,
    running: false,
  });

  const startLevel = useCallback((lvl: number) => {
    rngRef.current = createSeededRandom(seed ?? hashStringToSeed(`catch:${lvl}:${difficulty}`));
    setLevel(lvl);
    setCaught(0);
    setLives(maxLives);
    setStatus('playing');
    stateRef.current = {
      playerX: CANVAS_W / 2,
      moveDir: 0,
      items: [],
      spawnClock: 25,
      score: 0,
      lives: maxLives,
      running: true,
    };
  }, [difficulty, maxLives, seed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        if (stateRef.current.running) {
          e.preventDefault();
          stateRef.current.moveDir = -1;
        }
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        if (stateRef.current.running) {
          e.preventDefault();
          stateRef.current.moveDir = 1;
        }
      } else if (e.key === 'Enter' || e.code === 'Space') {
        if (status === 'ready' || status === 'lost') {
          e.preventDefault();
          startLevel(level);
        } else if (status === 'won' && level < TOTAL_LEVELS) {
          e.preventDefault();
          startLevel(level + 1);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (paused) {
        stateRef.current.moveDir = 0;
        return;
      }
      if ((e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') && stateRef.current.moveDir === -1) {
        stateRef.current.moveDir = 0;
      } else if ((e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') && stateRef.current.moveDir === 1) {
        stateRef.current.moveDir = 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [status, level, startLevel, paused]);

  useEffect(() => {
    if (status !== 'playing' || paused) return;
    stateRef.current.moveDir = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const surface = createHiDpiCanvasSurface(canvas, CANVAS_W, CANVAS_H);
    if (!surface) return;
    const { ctx } = surface;

    let rafId = 0;
    let lastTime = performance.now();
    const isHardFinal = level >= TOTAL_LEVELS - 1;
    const goal = isHardFinal ? 14 + level : 6 + level;
    const spawnInterval = Math.max(16, Math.round((isHardFinal ? 20 : Math.max(24, 48 - level * 1.4)) / profile.speedMultiplier));
    const baseFallSpeed = (isHardFinal ? 4.4 : 2.1 + level * 0.14) * profile.speedMultiplier;
    const badChance = isHardFinal ? 0.42 : Math.min(0.32, 0.15 + level * 0.01);

    const tick = (now: number) => {
      const s = stateRef.current;
      if (!s.running) return;

      const dt = Math.min(Math.max((now - lastTime) / 16.6667, 0.25), 2.5);
      lastTime = now;

      const playerSpeed = isHardFinal ? 8.2 : 6.8;
      s.playerX = Math.max(36, Math.min(CANVAS_W - 36, s.playerX + s.moveDir * playerSpeed * dt));

      s.spawnClock += dt;
      if (s.spawnClock >= spawnInterval) {
        s.spawnClock = 0;
        const isBad = rngRef.current() < badChance;
        const goodIcons = ['🍎', '⭐', '📮', '🍓'];
        s.items.push({
          x: 40 + rngRef.current() * (CANVAS_W - 80),
          y: -24,
          vy: baseFallSpeed + rngRef.current() * 1.1,
          kind: isBad ? 'bad' : 'good',
          icon: isBad ? '🪨' : goodIcons[Math.floor(rngRef.current() * goodIcons.length)],
        });
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, '#0f2d21');
      grad.addColorStop(1, '#184432');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Ground strip
      ctx.fillStyle = '#0c2118';
      ctx.fillRect(0, CANVAS_H - 30, CANVAS_W, 30);

      const playerY = CANVAS_H - 54;
      for (const item of s.items) {
        item.y += item.vy * dt;
        if (item.taken) continue;

        ctx.font = '30px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.icon, item.x, item.y);

        const dist = Math.hypot(s.playerX - item.x, playerY - item.y);
        if (dist < 42) {
          item.taken = true;
          if (item.kind === 'good') {
            s.score += 1;
            setCaught(s.score);
            playSparkle();
            if (s.score >= goal) {
              s.running = false;
              setStatus('won');
              playLevelUp();
              const mistakes = Math.max(0, maxLives - s.lives);
              const earnedStars = calculateLevelStars({
                mistakes,
                difficulty,
                bonusCompleted: s.lives === maxLives,
              });
              const scoreEarned = calculateLevelScore({
                level,
                basePoints: 120,
                mistakes,
                bonusObjectives: s.lives,
                difficulty,
              });
              onLevelCompleteRef.current(level, earnedStars, scoreEarned);
              return;
            }
          } else {
            s.lives -= 1;
            setLives(s.lives);
            playError();
            if (s.lives <= 0) {
              s.running = false;
              setStatus('lost');
              onLevelFailRef.current?.('lives');
              return;
            }
          }
        }
      }

      s.items = s.items.filter((i) => i.y < CANVAS_H + 30 && !i.taken);

      // Draw Pompón avatar
      const avatar = avatarImgRef.current;
      const r = 28;
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.playerX, playerY, r + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FCD34D';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s.playerX, playerY, r, 0, Math.PI * 2);
      ctx.clip();
      if (avatar && avatar.complete && avatar.naturalWidth > 0) {
        ctx.drawImage(avatar, s.playerX - r, playerY - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(s.playerX - r, playerY - r, r * 2, r * 2);
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      surface.dispose();
    };
  }, [difficulty, level, maxLives, paused, profile.speedMultiplier, status]);

  const moveWithPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !stateRef.current.running) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
    stateRef.current.playerX = Math.max(36, Math.min(CANVAS_W - 36, x));
  };

  const beginDirection = (direction: -1 | 1, event: ReactPointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    stateRef.current.moveDir = direction;
  };

  const endDirection = (event: ReactPointerEvent<HTMLButtonElement>) => {
    stateRef.current.moveDir = 0;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Harvest Catch · Level ${level}` : `Lluvia de Frutas y Sellos · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? `Catch ${targetCount} fruits, stars & stamps (🍎⭐📮) and dodge rocks (🪨)!`
              : `¡Atrapa ${targetCount} frutas, estrellas y sellos (🍎⭐📮) y esquiva las rocas (🪨)!`}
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
          { visual: '⬅️➡️', labelEs: 'Mueve a Pompón con flechas, A/D, deslizando o los botones.', labelEn: 'Move Pompón with arrows, A/D, dragging, or buttons.' },
          { visual: '🍎⭐', labelEs: 'Atrapa frutas, estrellas y sellos postales del cielo.', labelEn: 'Catch falling fruits, stars, and stamps.' },
          { visual: '🪨❤️', labelEs: 'Esquiva las rocas grises para no perder corazones.', labelEn: 'Dodge grey rocks to keep your hearts.' },
        ]}
        parentGuide={{
          ageEs: '4 a 12 años (no requiere saber leer).',
          ageEn: 'Ages 4 to 12 (no reading required).',
          skillEs: 'Reflejos visuales, coordinación lateral y toma rápida de decisiones.',
          skillEn: 'Visual reflexes, lateral coordination, and quick decision-making.',
          tipEs: 'En pantallas táctiles basta con deslizar el dedo sobre la zona verde; en ordenador pueden usar las flechas izquierda y derecha.',
          tipEn: 'On touchscreens simply slide a finger across the canvas; on computers use the Left and Right arrow keys.',
        }}
      />

      <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0d2219] shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200">
          <span>🍎 {caught} / {targetCount}</span>
          <span>{Array.from({ length: 3 }, (_, i) => (i < lives ? '❤️' : '🤍')).join(' ')}</span>
        </div>

        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            moveWithPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') moveWithPointer(e.clientX);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          className="h-auto w-full touch-none cursor-ew-resize select-none"
        />

        {status === 'playing' && (
          <div className="flex items-center justify-center gap-3 border-t border-white/10 bg-[#091913] p-3.5 sm:gap-5">
            <button
              type="button"
              onPointerDown={(e) => beginDirection(-1, e)}
              onPointerUp={endDirection}
              onPointerCancel={endDirection}
              onLostPointerCapture={() => { stateRef.current.moveDir = 0; }}
              className="inline-flex min-h-16 flex-1 max-w-52 items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-300/40 bg-emerald-500 px-6 text-base font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400 active:scale-95"
            >
              <ArrowLeft className="h-6 w-6 stroke-[2.5]" />
              {isEn ? 'Left' : 'Izquierda'}
            </button>
            <button
              type="button"
              onPointerDown={(e) => beginDirection(1, e)}
              onPointerUp={endDirection}
              onPointerCancel={endDirection}
              onLostPointerCapture={() => { stateRef.current.moveDir = 0; }}
              className="inline-flex min-h-16 flex-1 max-w-52 items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-300/40 bg-emerald-500 px-6 text-base font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400 active:scale-95"
            >
              {isEn ? 'Right' : 'Derecha'}
              <ArrowRight className="h-6 w-6 stroke-[2.5]" />
            </button>
          </div>
        )}

        {status !== 'playing' && (
          <div className="absolute inset-0 top-10 flex flex-col items-center justify-center bg-black/65 p-6 text-center backdrop-blur-xs">
            {status === 'ready' && (
              <button
                type="button"
                onClick={() => startLevel(level)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400"
              >
                <Play className="h-4 w-4 fill-current" />
                {isEn ? `Start Level ${level}` : `Empezar Nivel ${level}`}
              </button>
            )}
            {status === 'lost' && (
              <button
                type="button"
                onClick={() => startLevel(level)}
                className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
                {isEn ? 'Try again (Enter)' : 'Intentar otra vez (Enter)'}
              </button>
            )}
            {status === 'won' && (
              <>
                <p className="mb-3 inline-flex items-center gap-1.5 text-lg font-bold text-amber-300">
                  <Sparkles className="h-5 w-5" />
                  {isEn ? `Level ${level} cleared!` : `¡Nivel ${level} completado!`}
                </p>
                {level < TOTAL_LEVELS && (
                  <button
                    type="button"
                    onClick={() => startLevel(level + 1)}
                    className="rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    {isEn ? `Next level (${level + 1})` : `Siguiente nivel (${level + 1})`} →
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
