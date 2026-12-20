'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Star, Trophy, X } from '@phosphor-icons/react';

interface LevelCompleteToastProps {
  open: boolean;
  isEn: boolean;
  level: number;
  nextLevel: number;
  maxLevels: number;
  stars: number;
  scoreEarned: number;
  dailyBonusStars?: number;
  autoAdvance: boolean;
  countdownSeconds?: number;
  unlockedAchievementTitle?: string | null;
  onAdvance: () => void;
  onDismiss: () => void;
  onToggleAutoAdvance: (enabled: boolean) => void;
}

/**
 * Always-visible completion bar docked inside the game viewport so kids
 * never have to scroll to advance to the next level.
 */
export function LevelCompleteToast({
  open,
  isEn,
  level,
  nextLevel,
  maxLevels,
  stars,
  scoreEarned,
  dailyBonusStars = 0,
  autoAdvance,
  countdownSeconds = 3,
  unlockedAchievementTitle,
  onAdvance,
  onDismiss,
  onToggleAutoAdvance,
}: LevelCompleteToastProps) {
  const [remaining, setRemaining] = useState(countdownSeconds);
  const canAdvance = nextLevel > level && level < maxLevels;

  useEffect(() => {
    if (!open || !autoAdvance || !canAdvance) {
      return;
    }

    const startedAt = Date.now();
    const totalMs = countdownSeconds * 1000;

    const intervalId = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const nextRemaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      setRemaining(nextRemaining);
      if (elapsed >= totalMs) {
        window.clearInterval(intervalId);
        onAdvance();
      }
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [open, autoAdvance, canAdvance, countdownSeconds, onAdvance]);

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-2xl rounded-3xl border border-emerald-400/50 bg-[#0b2319]/95 p-4 text-white shadow-2xl backdrop-blur-md sm:bottom-5 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-emerald-300">
              {isEn ? `Level ${level} complete` : `Nivel ${level} completado`}
            </span>
            <span className="inline-flex items-center gap-0.5 text-amber-300" aria-label={isEn ? `${stars} stars` : `${stars} estrellas`}>
              {[1, 2, 3].map((idx) => (
                <Star key={idx} size={16} weight={idx <= stars ? 'fill' : 'regular'} aria-hidden="true" />
              ))}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-white">
              +{scoreEarned} pts
            </span>
          </div>

          {unlockedAchievementTitle && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
              <Trophy size={14} weight="fill" aria-hidden="true" />
              {isEn ? `Achievement unlocked: ${unlockedAchievementTitle}` : `Logro desbloqueado: ${unlockedAchievementTitle}`}
            </p>
          )}

          {dailyBonusStars > 0 && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Star size={14} weight="fill" aria-hidden="true" />
              {isEn
                ? `Daily challenge bonus: +${dailyBonusStars} stars`
                : `Reto del día: +${dailyBonusStars} estrellas extra`}
            </p>
          )}

          {canAdvance && (
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-emerald-100/80">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(event) => onToggleAutoAdvance(event.target.checked)}
                className="h-4 w-4 rounded border-emerald-300 accent-emerald-400"
              />
              <span>
                {autoAdvance
                  ? (isEn
                      ? `Next level automatically in ${remaining}s`
                      : `Siguiente nivel automático en ${remaining} s`)
                  : (isEn ? 'Auto advance turned off' : 'Avance automático desactivado')}
              </span>
            </label>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canAdvance && (
            <button
              type="button"
              onClick={onAdvance}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            >
              <span>{isEn ? `Level ${nextLevel}` : `Nivel ${nextLevel}`}</span>
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label={isEn ? 'Close notice' : 'Cerrar aviso'}
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
