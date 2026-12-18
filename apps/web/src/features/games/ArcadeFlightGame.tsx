'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Play, RotateCcw, Sparkles } from 'lucide-react';
import { playError, playJump, playLevelUp, playSparkle } from './gameAudio';

interface ArcadeFlightGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
}

const TOTAL_LEVELS = 6;

export function ArcadeFlightGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: ArcadeFlightGameProps) {
  const isEn = locale === 'en';
  const [level, setLevel] = useState(Math.min(initialLevel, TOTAL_LEVELS));
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [collected, setCollected] = useState(0);
  const targetCount = 4 + level * 2;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    playerY: 140,
    velocityY: 0,
    items: [] as Array<{ x: number; y: number; kind: 'star' | 'cloud'; taken?: boolean }>,
    frame: 0,
    score: 0,
    running: false,
  });

  const startLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setCollected(0);
    setStatus('playing');
    stateRef.current = {
      playerY: 140,
      velocityY: 0,
      items: [],
      frame: 0,
      score: 0,
      running: true,
    };
  }, []);

  const flap = useCallback(() => {
    if (!stateRef.current.running) return;
    stateRef.current.velocityY = -5.6;
    playJump();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        if (stateRef.current.running) {
          e.preventDefault();
          flap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap]);

  useEffect(() => {
    if (status !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const speed = 2.4 + level * 0.45;
    const goal = 4 + level * 2;

    const tick = () => {
      const s = stateRef.current;
      if (!s.running) return;

      s.frame += 1;
      s.velocityY += 0.24;
      s.playerY = Math.max(22, Math.min(canvas.height - 26, s.playerY + s.velocityY));

      if (s.frame % Math.max(28, 52 - level * 4) === 0) {
        const isCloud = Math.random() < Math.min(0.45, 0.22 + level * 0.04);
        s.items.push({
          x: canvas.width + 24,
          y: 34 + Math.random() * (canvas.height - 68),
          kind: isCloud ? 'cloud' : 'star',
        });
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#0c271d');
      grad.addColorStop(1, '#153e2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw & update items
      for (const item of s.items) {
        item.x -= speed;
        if (item.taken) continue;

        ctx.font = item.kind === 'star' ? '24px sans-serif' : '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.kind === 'star' ? '✉️' : '⛈️', item.x, item.y);

        const dist = Math.hypot(68 - item.x, s.playerY - item.y);
        if (dist < 26) {
          item.taken = true;
          if (item.kind === 'star') {
            s.score += 1;
            setCollected(s.score);
            playSparkle();
            if (s.score >= goal) {
              s.running = false;
              setStatus('won');
              playLevelUp();
              onLevelComplete(level, 3, level * 150 + s.score * 30);
              return;
            }
          } else {
            s.running = false;
            setStatus('lost');
            playError();
            return;
          }
        }
      }

      s.items = s.items.filter((i) => i.x > -30 && !i.taken);

      // Draw Curileta player
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🦎', 68, s.playerY);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, level, onLevelComplete]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            {isEn ? `Curileta’s Flight · Level ${level}/${TOTAL_LEVELS}` : `Vuelo de Curileta · Nivel ${level}/${TOTAL_LEVELS}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? `Tap or press Space to fly. Collect ${targetCount} letters (✉️) and avoid storm clouds (⛈️)!`
              : `Toca la pantalla o pulsa Espacio para volar. ¡Recoge ${targetCount} cartas (✉️) y esquiva las nubes (⛈️)!`}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map((lvl) => {
            const locked = lvl > unlockedLevel;
            return (
              <button
                key={lvl}
                type="button"
                disabled={locked}
                onClick={() => startLevel(lvl)}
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

      <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0d2219] shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200">
          <span>✉️ {collected} / {targetCount}</span>
          <span>{isEn ? 'Speed' : 'Velocidad'}: {level}x</span>
        </div>

        <canvas
          ref={canvasRef}
          width={640}
          height={280}
          onPointerDown={flap}
          className="h-auto w-full touch-none cursor-pointer"
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 top-10 flex flex-col items-center justify-center bg-black/65 p-6 text-center backdrop-blur-xs">
            {status === 'ready' && (
              <>
                <p className="mb-3 text-lg font-bold text-white">
                  {isEn ? `Ready for Level ${level}?` : `¿Listo para el Nivel ${level}?`}
                </p>
                <button
                  type="button"
                  onClick={() => startLevel(level)}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {isEn ? 'Start flying' : '¡A volar!'}
                </button>
              </>
            )}
            {status === 'lost' && (
              <>
                <p className="mb-3 text-lg font-bold text-rose-300">
                  {isEn ? 'Oops, a storm cloud! Try again.' : '¡Vaya, una nube! Inténtalo otra vez.'}
                </p>
                <button
                  type="button"
                  onClick={() => startLevel(level)}
                  className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isEn ? 'Retry level' : 'Reintentar nivel'}
                </button>
              </>
            )}
            {status === 'won' && (
              <>
                <p className="mb-3 inline-flex items-center gap-1.5 text-lg font-bold text-amber-300">
                  <Sparkles className="h-5 w-5" />
                  {isEn ? `Level ${level} cleared!` : `¡Nivel ${level} completado!`}
                </p>
                {level < TOTAL_LEVELS ? (
                  <button
                    type="button"
                    onClick={() => startLevel(level + 1)}
                    className="rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    {isEn ? `Next level (${level + 1})` : `Siguiente nivel (${level + 1})`} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startLevel(1)}
                    className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    {isEn ? 'Play again from Level 1' : 'Jugar de nuevo desde el Nivel 1'}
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
