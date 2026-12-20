'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import type { Locale } from '@curileta/i18n';
import { Sparkles, Trophy, X } from 'lucide-react';
import { playGrandVictory } from './gameAudio';

interface ConfettiCelebrationProps {
  open: boolean;
  locale: Locale;
  gameTitle: string;
  dailyBonusStars?: number;
  onClose: () => void;
}

const COLORS = ['#FBBF24', '#34D399', '#60A5FA', '#F472B6', '#A78BFA', '#FB7185', '#FDE047'];

export function ConfettiCelebration({
  open,
  locale,
  gameTitle,
  dailyBonusStars = 0,
  onClose,
}: ConfettiCelebrationProps) {
  const isEn = locale === 'en';
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    playGrandVictory();

    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;

    const resize = () => {
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;
      canvas.width = Math.round(viewWidth * dpr);
      canvas.height = Math.round(viewHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 140 }, (_, i) => ({
      x: Math.random() * viewWidth,
      y: -20 - Math.random() * viewHeight * 0.7,
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4,
      size: 6 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.16,
      color: COLORS[i % COLORS.length],
    }));

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > viewHeight + 30) {
          p.y = -20;
          p.x = Math.random() * viewWidth;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Grand finale celebration' : 'Gran celebración final'}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border-2 border-amber-400 bg-[#12261d] p-7 text-center text-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label={isEn ? 'Close' : 'Cerrar'}
          className="absolute right-4 top-4 inline-flex min-h-12 min-w-12 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-amber-400 bg-amber-400/20 shadow-lg">
          <Image
            src="/images/characters/avatars/curileta.webp"
            alt="Curileta"
            width={96}
            height={96}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? 'MASTER EXPLORER!' : '¡CAMPEÓN EXPLORADOR!'}</span>
        </div>

        <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {isEn ? 'You beat every level!' : '¡Completaste todos los niveles!'}
        </h3>

        <p className="mt-2 text-sm text-slate-200">
          {isEn
            ? `Curileta and all her friends celebrate your victory in ${gameTitle}!`
            : `¡Curileta y todos sus amigos celebran tu victoria en ${gameTitle}!`}
        </p>

        {dailyBonusStars > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isEn
              ? `Daily challenge bonus: +${dailyBonusStars} stars`
              : `Reto del día: +${dailyBonusStars} estrellas extra`}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? 'Keep exploring!' : '¡Seguir explorando!'}</span>
        </button>
      </div>
    </div>
  );
}
