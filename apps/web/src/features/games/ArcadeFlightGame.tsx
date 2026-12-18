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
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const stateRef = useRef({
    playerY: 170,
    velocityY: 0,
    items: [] as Array<{ x: number; y: number; kind: 'star' | 'cloud'; taken?: boolean }>,
    frame: 0,
    score: 0,
    running: false,
  });

  useEffect(() => {
    const img = new window.Image();
    img.src = '/images/characters/avatars/curileta.webp';
    avatarImgRef.current = img;
  }, []);

  const startLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setCollected(0);
    setStatus('playing');
    stateRef.current = {
      playerY: 170,
      velocityY: 0,
      items: [],
      frame: 0,
      score: 0,
      running: true,
    };
  }, []);

  const flap = useCallback(() => {
    if (!stateRef.current.running) return;
    stateRef.current.velocityY = -5.8;
    playJump();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        if (stateRef.current.running) {
          e.preventDefault();
          flap();
        } else if (status === 'ready' || status === 'lost') {
          e.preventDefault();
          startLevel(level);
        }
      } else if (e.key === 'Enter') {
        if (status === 'ready' || status === 'lost') startLevel(level);
        else if (status === 'won' && level < TOTAL_LEVELS) startLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap, startLevel, status, level]);

  useEffect(() => {
    if (status !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const speed = 2.8 + level * 0.45;
    const goal = 4 + level * 2;

    const tick = () => {
      const s = stateRef.current;
      if (!s.running) return;

      s.frame += 1;
      s.velocityY += 0.24;
      s.playerY = Math.max(28, Math.min(canvas.height - 28, s.playerY + s.velocityY));

      if (s.frame % Math.max(26, 48 - level * 4) === 0) {
        const isCloud = Math.random() < Math.min(0.45, 0.22 + level * 0.04);
        s.items.push({
          x: canvas.width + 28,
          y: 40 + Math.random() * (canvas.height - 80),
          kind: isCloud ? 'cloud' : 'star',
        });
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#0c271d');
      grad.addColorStop(1, '#153e2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (const item of s.items) {
        item.x -= speed;
        if (item.taken) continue;

        ctx.font = item.kind === 'star' ? '28px sans-serif' : '34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.kind === 'star' ? '✉️' : '⛈️', item.x, item.y);

        const dist = Math.hypot(86 - item.x, s.playerY - item.y);
        if (dist < 32) {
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

      s.items = s.items.filter((i) => i.x > -34 && !i.taken);

      // Draw real Curileta face avatar inside circular golden ring
      const avatar = avatarImgRef.current;
      const px = 86;
      const py = s.playerY;
      const radius = 24;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FCD34D';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.clip();
      if (avatar && avatar.complete && avatar.naturalWidth > 0) {
        ctx.drawImage(avatar, px - radius, py - radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, level, onLevelComplete]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Curileta’s Flight · Level ${level}/${TOTAL_LEVELS}` : `Vuelo de Curileta · Nivel ${level}/${TOTAL_LEVELS}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? `Tap or press Space / Up / W to fly. Collect ${targetCount} letters (✉️) and avoid storm clouds (⛈️)!`
              : `Toca la pantalla o pulsa Espacio / Flecha arriba / W para volar. ¡Recoge ${targetCount} cartas (✉️) y esquiva nubes (⛈️)!`}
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
                className={`h-10 w-10 rounded-xl text-xs font-bold transition ${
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

      <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0d2219] shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200">
          <span>✉️ {collected} / {targetCount}</span>
          <span>{isEn ? 'Speed' : 'Velocidad'}: {level}x</span>
        </div>

        <canvas
          ref={canvasRef}
          width={760}
          height={360}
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
                  {isEn ? 'Start flying (Space / Enter)' : '¡A volar! (Espacio / Enter)'}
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
                  {isEn ? 'Retry level (Enter)' : 'Reintentar nivel (Enter)'}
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
