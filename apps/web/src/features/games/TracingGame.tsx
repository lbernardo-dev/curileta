'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Sparkles } from 'lucide-react';
import type { GameComponentProps } from './core/types';
import { useGameSession } from './core/useGameSession';
import { getDifficultyProfile } from './core/difficulty';
import type { Difficulty } from './gameProgress';
import { playLevelUp, playSparkle } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { TRACE_LEVELS } from './core/content/tracing';

const LOGICAL_SIZE = 440;

function getTraceSettings(difficulty: Difficulty): { hitRadius: number; goalPct: number } {
  const profile = getDifficultyProfile(difficulty);
  if (profile.id === 'explorer') return { hitRadius: 44, goalPct: 72 };
  if (profile.id === 'adventurer') return { hitRadius: 34, goalPct: 82 };
  return { hitRadius: 26, goalPct: 90 };
}

export function TracingGame({
  locale,
  initialLevel,
  unlockedLevel,
  difficulty = 'explorer',
  onLevelComplete,
  onHudUpdate,
  paused = false,
  guideSeen,
  onGuideSeen,
}: GameComponentProps) {
  const isEn = locale === 'en';
  const totalLevels = TRACE_LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [attempt, setAttempt] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [completed, setCompleted] = useState(false);

  const traceSettings = useMemo(() => getTraceSettings(difficulty), [difficulty]);
  const shape = TRACE_LEVELS[level - 1] ?? TRACE_LEVELS[0]!;

  const session = useGameSession({
    level,
    difficulty,
    paused,
    supportsTimer: false,
    supportsLives: false,
    finished: completed,
    onLevelComplete,
    onHudUpdate,
  });
  const hintsEnabled = session.profile.hintsEnabled;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const hitIndicesRef = useRef<Set<number>>(new Set());
  const userPathsRef = useRef<Array<Array<[number, number]>>>([]);

  const getGuideCheckpoints = useCallback((width: number, height: number) => {
    const dense: Array<[number, number]> = [];
    for (let i = 0; i < shape.points.length - 1; i++) {
      const [x1, y1] = shape.points[i]!;
      const [x2, y2] = shape.points[i + 1]!;
      for (let s = 0; s <= 8; s++) {
        const t = s / 8;
        dense.push([(x1 + (x2 - x1) * t) * width, (y1 + (y2 - y1) * t) * height]);
      }
    }
    return dense;
  }, [shape]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const logicalSize = LOGICAL_SIZE;
    if (canvas.width !== logicalSize * dpr || canvas.height !== logicalSize * dpr) {
      canvas.width = logicalSize * dpr;
      canvas.height = logicalSize * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    const w = logicalSize;
    const h = logicalSize;
    ctx.clearRect(0, 0, w, h);

    // Soft ambient path glow
    ctx.save();
    ctx.strokeStyle = hintsEnabled ? 'rgba(52, 211, 153, 0.16)' : 'rgba(52, 211, 153, 0.08)';
    ctx.lineWidth = hintsEnabled ? 46 : 34;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    shape.points.forEach(([nx, ny], idx) => {
      if (idx === 0) ctx.moveTo(nx * w, ny * h);
      else ctx.lineTo(nx * w, ny * h);
    });
    ctx.stroke();
    ctx.restore();

    // Dotted guide path
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([8, 16]);
    ctx.beginPath();
    shape.points.forEach(([nx, ny], idx) => {
      if (idx === 0) ctx.moveTo(nx * w, ny * h);
      else ctx.lineTo(nx * w, ny * h);
    });
    ctx.stroke();
    ctx.restore();

    // Checkpoints visual dots
    const checkpoints = getGuideCheckpoints(w, h);
    checkpoints.forEach(([cx, cy], idx) => {
      if (hitIndicesRef.current.has(idx)) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#34D399';
        ctx.fill();
      }
    });

    // Highlight the next point to trace so children know where to continue
    const nextIdx = checkpoints.findIndex((_, idx) => !hitIndicesRef.current.has(idx));
    if (nextIdx >= 0 && !completed) {
      const [nx, ny] = checkpoints[nextIdx]!;
      ctx.beginPath();
      ctx.arc(nx, ny, hintsEnabled ? 14 : 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(nx, ny, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE68A';
      ctx.fill();
    }

    // End marker
    const [ex, ey] = shape.points[shape.points.length - 1] ?? [0.5, 0.5];
    ctx.beginPath();
    ctx.arc(ex * w, ey * h, 11, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Start dot + direction arrow
    const [sx, sy] = shape.points[0] ?? [0.5, 0.5];
    const [dx, dy] = shape.points[1] ?? shape.points[0] ?? [0.5, 0.5];
    ctx.beginPath();
    ctx.arc(sx * w, sy * h, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#34D399';
    ctx.fill();
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', sx * w, sy * h);

    if (dx !== sx || dy !== sy) {
      const angle = Math.atan2((dy - sy) * h, (dx - sx) * w);
      ctx.save();
      ctx.translate(sx * w, sy * h);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(27, 0);
      ctx.lineTo(14, -8);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
      ctx.restore();
    }

    // User strokes
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of userPathsRef.current) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      stroke.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.restore();
  }, [shape, getGuideCheckpoints, hintsEnabled, completed]);

  const resetTrace = useCallback((targetLevel: number) => {
    if (targetLevel !== level) setLevel(targetLevel);
    hitIndicesRef.current = new Set();
    userPathsRef.current = [];
    setAttempt((value) => value + 1);
    setProgressPct(0);
    setCompleted(false);
    if (targetLevel === level) session.resetSession();
  }, [level, session]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, level, attempt]);

  const completeTrace = useCallback((pct: number) => {
    setCompleted(true);
    playLevelUp();
    session.finishLevel({
      basePoints: 110,
      bonusObjectives: pct >= 90 ? 1 : 0,
      bonusCompleted: pct >= 90,
    });
  }, [session]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'r') resetTrace(level);
      else if (e.key === 'Enter' && completed && level < totalLevels) resetTrace(level + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [level, completed, totalLevels, resetTrace, paused]);

  const handlePointer = (clientX: number, clientY: number, isStart = false) => {
    const canvas = canvasRef.current;
    if (!canvas || completed || paused) return;
    const rect = canvas.getBoundingClientRect();
    const logicalSize = LOGICAL_SIZE;
    const x = ((clientX - rect.left) / rect.width) * logicalSize;
    const y = ((clientY - rect.top) / rect.height) * logicalSize;

    if (isStart) {
      userPathsRef.current.push([[x, y]]);
    } else {
      const currentStroke = userPathsRef.current[userPathsRef.current.length - 1];
      if (currentStroke) currentStroke.push([x, y]);
    }

    const checkpoints = getGuideCheckpoints(logicalSize, logicalSize);
    const prevPct = Math.round((hitIndicesRef.current.size / checkpoints.length) * 100);
    const baseRadius = traceSettings.hitRadius;
    const hitRadius = level >= totalLevels - 1 ? Math.max(22, baseRadius - 6) : baseRadius;
    const goalPct = traceSettings.goalPct;
    let newlyHit = false;
    checkpoints.forEach(([cx, cy], idx) => {
      if (Math.hypot(x - cx, y - cy) < hitRadius && !hitIndicesRef.current.has(idx)) {
        hitIndicesRef.current.add(idx);
        newlyHit = true;
      }
    });

    if (newlyHit) {
      const pct = Math.min(100, Math.round((hitIndicesRef.current.size / checkpoints.length) * 100));
      setProgressPct(pct);
      if (Math.floor(pct / 25) > Math.floor(prevPct / 25)) playSparkle();
      if (pct >= goalPct && !completed) {
        completeTrace(pct);
      }
    }

    drawCanvas();
  };

  const advanceAccessibleStep = useCallback(() => {
    if (completed || paused) return;
    const logicalSize = LOGICAL_SIZE;
    const checkpoints = getGuideCheckpoints(logicalSize, logicalSize);
    const stepSize = Math.max(2, Math.ceil(checkpoints.length / 6));
    let added = 0;
    // Advance only the next unvisited checkpoints so the guided step follows the path order.
    for (let i = 0; i < checkpoints.length && added < stepSize; i++) {
      if (!hitIndicesRef.current.has(i)) {
        hitIndicesRef.current.add(i);
        added += 1;
      }
    }
    const pct = Math.min(100, Math.round((hitIndicesRef.current.size / checkpoints.length) * 100));
    setProgressPct(pct);
    playSparkle();
    if (pct >= traceSettings.goalPct && !completed) {
      completeTrace(pct);
    }
    drawCanvas();
  }, [completed, completeTrace, drawCanvas, getGuideCheckpoints, paused, traceSettings.goalPct]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            {isEn ? `Magic Tracing · ${shape.titleEn}` : `Trazos Mágicos · ${shape.titleEs}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? 'Follow the dotted path starting from the green circle with your finger or mouse.'
              : 'Sigue el camino punteado empezando desde el círculo verde con tu dedo o ratón.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TRACE_LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((item, idx) => {
            const lvl = idx + 1;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => resetTrace(lvl)}
                className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <GameGuidePanel
        locale={locale}
        guideSeen={guideSeen}
        onGuideSeen={onGuideSeen}
        steps={[
          { visual: '🟢', labelEs: 'Empieza en el círculo verde con el número 1 y sigue la flecha.', labelEn: 'Start on the green circle marked 1 and follow the arrow.' },
          { visual: '✍️', labelEs: 'Dibuja despacio sobre la línea de puntos con tu dedo o ratón.', labelEn: 'Draw slowly along the dotted line with your finger or mouse.' },
          { visual: '✨', labelEs: 'Completa el 80% del camino para desbloquear la siguiente letra.', labelEn: 'Cover 80% of the path to unlock the next letter.' },
        ]}
        parentGuide={{
          ageEs: '4 a 8 años.',
          ageEn: 'Ages 4 to 8.',
          skillEs: 'Motricidad fina, preescritura, reconocimiento de letras y números.',
          skillEn: 'Fine motor skills, pre-writing, letter and number recognition.',
          tipEs: 'Anímales a seguir la dirección desde el punto verde «1». Si se salen mucho, pulsa la tecla R o «Borrar y repetir» para empezar sin frustración.',
          tipEn: 'Encourage them to start from the green “1” dot. If they drift off, press R or “Clear & retry” for a fresh start.',
        }}
      />

      <div className="grid items-center gap-6 lg:grid-cols-[1fr_15rem]">
        <div className="mx-auto w-full max-w-[460px] overflow-hidden rounded-2xl border border-amber-400/30 bg-[#0d2219] p-3.5 shadow-xl">
          <canvas
            ref={canvasRef}
            width={440}
            height={440}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              isDrawingRef.current = true;
              handlePointer(e.clientX, e.clientY, true);
            }}
            onPointerMove={(e) => {
              if (!isDrawingRef.current) return;
              handlePointer(e.clientX, e.clientY, false);
            }}
            onPointerUp={(e) => {
              isDrawingRef.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => {
              isDrawingRef.current = false;
            }}
            onLostPointerCapture={() => {
              isDrawingRef.current = false;
            }}
            className="h-auto w-full touch-none rounded-xl bg-[#091913] cursor-crosshair"
          />
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <Image
              src="/images/characters/avatars/curileta.webp"
              alt="Curileta"
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover ring-2 ring-amber-300/60"
            />
            <span className="text-xs font-semibold text-slate-200">
              {isEn ? 'Trace cleanly! Press R to clear.' : '¡Traza despacio! Pulsa R para borrar.'}
            </span>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-300">
              <span>{isEn ? 'Trace progress' : 'Progreso del trazo'}</span>
              <span className="text-amber-300">{progressPct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-amber-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <button
            type="button"
            onClick={advanceAccessibleStep}
            disabled={completed}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
          >
            {isEn ? 'Trace next step' : 'Trazar siguiente tramo'}
          </button>

          <button
            type="button"
            onClick={() => resetTrace(level)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Eraser className="h-3.5 w-3.5" />
            {isEn ? 'Clear & retry' : 'Borrar y repetir'}
          </button>

          {completed && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-400/15 p-3 text-center">
              <p className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'Awesome tracing!' : '¡Trazo perfecto!'}
              </p>
              {level < totalLevels && (
                <button
                  type="button"
                  onClick={() => resetTrace(level + 1)}
                  className="mt-2 w-full rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  {isEn ? `Next (${TRACE_LEVELS[level]!.label})` : `Siguiente (${TRACE_LEVELS[level]!.label})`} →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
