'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Eraser, Sparkles } from 'lucide-react';
import { playLevelUp, playSparkle } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface TracingGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
}

interface TraceShape {
  label: string;
  titleEs: string;
  titleEn: string;
  points: Array<[number, number]>; // normalized 0..1
}

const TRACE_LEVELS: TraceShape[] = [
  { label: 'L', titleEs: 'Letra L de Lagartija', titleEn: 'Letter L for Lizard', points: [[0.3, 0.2], [0.3, 0.8], [0.72, 0.8]] },
  { label: 'C', titleEs: 'Letra C de Curileta', titleEn: 'Letter C for Curileta', points: [[0.7, 0.25], [0.45, 0.18], [0.25, 0.35], [0.22, 0.52], [0.26, 0.72], [0.48, 0.82], [0.72, 0.74]] },
  { label: 'O', titleEs: 'Letra O de Oso', titleEn: 'Letter O for Ocean', points: [[0.5, 0.18], [0.72, 0.28], [0.78, 0.5], [0.72, 0.72], [0.5, 0.82], [0.28, 0.72], [0.22, 0.5], [0.28, 0.28], [0.5, 0.18]] },
  { label: 'A', titleEs: 'Letra A de Aventura', titleEn: 'Letter A for Adventure', points: [[0.24, 0.82], [0.5, 0.18], [0.76, 0.82]] },
  { label: 'M', titleEs: 'Letra M de Mapa', titleEn: 'Letter M for Map', points: [[0.2, 0.82], [0.24, 0.22], [0.5, 0.55], [0.76, 0.22], [0.8, 0.82]] },
  { label: 'S', titleEs: 'Letra S de Sol', titleEn: 'Letter S for Sun', points: [[0.7, 0.24], [0.48, 0.18], [0.28, 0.3], [0.36, 0.48], [0.64, 0.55], [0.72, 0.72], [0.5, 0.84], [0.26, 0.76]] },
  { label: 'E', titleEs: 'Letra E de Estrella', titleEn: 'Letter E for Explorer', points: [[0.7, 0.2], [0.3, 0.2], [0.3, 0.5], [0.62, 0.5], [0.3, 0.5], [0.3, 0.8], [0.72, 0.8]] },
  { label: '1', titleEs: 'Número 1', titleEn: 'Number 1', points: [[0.35, 0.32], [0.52, 0.18], [0.52, 0.82]] },
  { label: '2', titleEs: 'Número 2', titleEn: 'Number 2', points: [[0.28, 0.34], [0.45, 0.18], [0.68, 0.26], [0.68, 0.46], [0.28, 0.82], [0.74, 0.82]] },
  { label: '3', titleEs: 'Número 3', titleEn: 'Number 3', points: [[0.3, 0.24], [0.56, 0.18], [0.7, 0.34], [0.48, 0.48], [0.72, 0.64], [0.56, 0.82], [0.28, 0.76]] },
];

export function TracingGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: TracingGameProps) {
  const isEn = locale === 'en';
  const totalLevels = TRACE_LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [progressPct, setProgressPct] = useState(0);
  const [completed, setCompleted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const hitIndicesRef = useRef<Set<number>>(new Set());
  const userPathsRef = useRef<Array<Array<[number, number]>>>([]);

  const shape = TRACE_LEVELS[level - 1];

  const getGuideCheckpoints = useCallback((width: number, height: number) => {
    const dense: Array<[number, number]> = [];
    for (let i = 0; i < shape.points.length - 1; i++) {
      const [x1, y1] = shape.points[i];
      const [x2, y2] = shape.points[i + 1];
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dotted guide path
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 22;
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

    // Start dot
    const [sx, sy] = shape.points[0];
    ctx.beginPath();
    ctx.arc(sx * w, sy * h, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#34D399';
    ctx.fill();
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', sx * w, sy * h);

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
  }, [shape, getGuideCheckpoints]);

  const resetTrace = useCallback((targetLevel: number) => {
    setLevel(targetLevel);
    hitIndicesRef.current = new Set();
    userPathsRef.current = [];
    setProgressPct(0);
    setCompleted(false);
  }, []);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, level]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'r') resetTrace(level);
      else if (e.key === 'Enter' && completed && level < totalLevels) resetTrace(level + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [level, completed, totalLevels, resetTrace]);

  const handlePointer = (clientX: number, clientY: number, isStart = false) => {
    const canvas = canvasRef.current;
    if (!canvas || completed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    if (isStart) {
      userPathsRef.current.push([[x, y]]);
    } else {
      const currentStroke = userPathsRef.current[userPathsRef.current.length - 1];
      if (currentStroke) currentStroke.push([x, y]);
    }

    const checkpoints = getGuideCheckpoints(canvas.width, canvas.height);
    const prevPct = Math.round((hitIndicesRef.current.size / checkpoints.length) * 100);
    let newlyHit = false;
    checkpoints.forEach(([cx, cy], idx) => {
      if (Math.hypot(x - cx, y - cy) < 36 && !hitIndicesRef.current.has(idx)) {
        hitIndicesRef.current.add(idx);
        newlyHit = true;
      }
    });

    if (newlyHit) {
      const pct = Math.min(100, Math.round((hitIndicesRef.current.size / checkpoints.length) * 100));
      setProgressPct(pct);
      if (Math.floor(pct / 25) > Math.floor(prevPct / 25)) playSparkle();
      if (pct >= 80 && !completed) {
        setCompleted(true);
        playLevelUp();
        onLevelComplete(level, 3, level * 110 + 90);
      }
    }

    drawCanvas();
  };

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
          {TRACE_LEVELS.map((item, idx) => {
            const lvl = idx + 1;
            const locked = lvl > unlockedLevel;
            return (
              <button
                key={item.label}
                type="button"
                disabled={locked}
                onClick={() => resetTrace(lvl)}
                className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : locked
                      ? 'cursor-not-allowed bg-white/5 text-slate-500'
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
        steps={[
          { visual: '🟢', labelEs: 'Empieza en el círculo verde con el número 1.', labelEn: 'Start on the green circle marked with number 1.' },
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
            onPointerUp={() => {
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
            onClick={() => resetTrace(level)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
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
                  {isEn ? `Next (${TRACE_LEVELS[level].label})` : `Siguiente (${TRACE_LEVELS[level].label})`} →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
