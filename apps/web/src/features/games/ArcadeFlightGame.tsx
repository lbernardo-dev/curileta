'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Play, RotateCcw, Sparkles } from 'lucide-react';
import { getDifficultyProfile } from './core/difficulty';
import { calculateLevelScore, calculateLevelStars } from './core/scoring';
import { createSeededRandom, hashStringToSeed } from './core/seededRandom';
import type { GameComponentProps } from './core/types';
import { playError, playJump, playLevelUp, playSparkle } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';
import { GAME_MAX_LEVELS } from './gameProgress';
import { createHiDpiCanvasSurface } from './core/canvas';

const TOTAL_LEVELS = GAME_MAX_LEVELS['arcade'];
const PLAYER_X = 96;
const PLAYER_RADIUS = 24;
const CANVAS_W = 760;
const CANVAS_H = 360;

export function ArcadeFlightGame({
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
  const [collected, setCollected] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const targetCount = level >= TOTAL_LEVELS - 1 ? 8 + level : 4 + level;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const onLevelCompleteRef = useRef(onLevelComplete);
  const onLevelFailRef = useRef(onLevelFail);
  const onHudUpdateRef = useRef(onHudUpdate);
  const rngRef = useRef(createSeededRandom(seed ?? hashStringToSeed(`arcade:${initialLevel}:${difficulty}`)));

  useEffect(() => {
    onLevelCompleteRef.current = onLevelComplete;
    onLevelFailRef.current = onLevelFail;
    onHudUpdateRef.current = onHudUpdate;
  }, [onLevelComplete, onLevelFail, onHudUpdate]);

  useEffect(() => {
    onHudUpdateRef.current?.({ lives, maxLives, timeRemainingMs: null });
  }, [lives, maxLives]);

  const stateRef = useRef({
    playerY: 165,
    velocityY: 0,
    items: [] as Array<{ x: number; y: number; kind: 'star' | 'cloud'; taken?: boolean }>,
    spawnClock: 0,
    elapsedFrames: 0,
    score: 0,
    lives: maxLives,
    invulnerableUntil: 0,
    running: false,
  });

  useEffect(() => {
    const img = new window.Image();
    img.src = '/images/characters/avatars/curileta.webp';
    avatarImgRef.current = img;
  }, []);

  const startLevel = useCallback((lvl: number) => {
    rngRef.current = createSeededRandom(seed ?? hashStringToSeed(`arcade:${lvl}:${difficulty}`));
    setLevel(lvl);
    setCollected(0);
    setLives(maxLives);
    setStatus('playing');
    stateRef.current = {
      playerY: 165,
      velocityY: -2.6,
      items: [],
      spawnClock: 30,
      elapsedFrames: 0,
      score: 0,
      lives: maxLives,
      invulnerableUntil: 0,
      running: true,
    };
  }, [difficulty, maxLives, seed]);

  const flap = useCallback(() => {
    if (!stateRef.current.running) return;
    stateRef.current.velocityY = -5.4;
    playJump();
  }, []);

  const dive = useCallback(() => {
    if (!stateRef.current.running) return;
    stateRef.current.velocityY = Math.min(5.5, stateRef.current.velocityY + 2.4);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (stateRef.current.running) {
          flap();
        } else if (status === 'ready' || status === 'lost') {
          startLevel(level);
        }
      } else if (e.code === 'ArrowDown' || e.key.toLowerCase() === 's') {
        if (stateRef.current.running) {
          e.preventDefault();
          dive();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (status === 'ready' || status === 'lost') startLevel(level);
        else if (status === 'won' && level < TOTAL_LEVELS) startLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap, dive, startLevel, status, level, paused]);

  useEffect(() => {
    if (status !== 'playing' || paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const surface = createHiDpiCanvasSurface(canvas, CANVAS_W, CANVAS_H);
    if (!surface) return;
    const { ctx } = surface;

    let rafId = 0;
    let lastTime = performance.now();
    const isFinalHard = level >= TOTAL_LEVELS - 1;
    const speed = (isFinalHard ? 4.8 + (level - 16) * 0.6 : 2.3 + level * 0.16) * profile.speedMultiplier;
    const spawnInterval = Math.max(18, Math.round((isFinalHard ? 24 : Math.max(28, 52 - level * 1.4)) / profile.speedMultiplier));
    const goal = isFinalHard ? 8 + level : 4 + level;

    const tick = (now: number) => {
      const s = stateRef.current;
      if (!s.running) return;

      // Normalize physics to 60fps so 120Hz/144Hz displays don't run at double speed
      const dt = Math.min(Math.max((now - lastTime) / 16.6667, 0.25), 2.5);
      lastTime = now;

      s.elapsedFrames += dt;
      s.spawnClock += dt;
      s.velocityY = Math.min(6.8, s.velocityY + 0.21 * dt);
      s.playerY += s.velocityY * dt;

      // Gentle bounce at top and bottom bounds so kids never get stuck
      if (s.playerY < 30) {
        s.playerY = 30;
        s.velocityY = Math.max(0, s.velocityY * 0.3);
      } else if (s.playerY > CANVAS_H - 30) {
        s.playerY = CANVAS_H - 30;
        s.velocityY = -2.2;
      }

      if (s.spawnClock >= spawnInterval) {
        s.spawnClock = 0;
        // First 90 frames (~1.5s) spawn only helpful letters so the child gets oriented
        const allowCloud = s.elapsedFrames > 90;
        const cloudChance = level >= TOTAL_LEVELS - 1 ? 0.48 : Math.min(0.4, 0.18 + level * 0.015);
        const isCloud = allowCloud && rngRef.current() < cloudChance;
        s.items.push({
          x: CANVAS_W + 28,
          y: 44 + rngRef.current() * (CANVAS_H - 88),
          kind: isCloud ? 'cloud' : 'star',
        });
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, '#0c271d');
      grad.addColorStop(1, '#153e2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle decorative clouds/stars in background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let i = 0; i < 6; i++) {
        const bgX = ((i * 155 - s.elapsedFrames * 0.6) % (CANVAS_W + 80) + CANVAS_W + 80) % (CANVAS_W + 80) - 40;
        const bgY = 36 + (i * 53) % (CANVAS_H - 72);
        ctx.beginPath();
        ctx.arc(bgX, bgY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const item of s.items) {
        item.x -= speed * dt;
        if (item.taken) continue;

        ctx.save();
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.kind === 'star' ? 20 : 22, 0, Math.PI * 2);
        ctx.fillStyle = item.kind === 'star' ? 'rgba(251, 191, 36, 0.16)' : 'rgba(244, 63, 94, 0.18)';
        ctx.fill();
        ctx.font = item.kind === 'star' ? '26px sans-serif' : '30px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.kind === 'star' ? '✉️' : '⛈️', item.x, item.y + 1);
        ctx.restore();

        const dist = Math.hypot(PLAYER_X - item.x, s.playerY - item.y);
        if (dist < 36) {
          if (item.kind === 'star') {
            item.taken = true;
            s.score += 1;
            setCollected(s.score);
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
                basePoints: 140,
                mistakes,
                bonusObjectives: s.lives,
                difficulty,
              });
              onLevelCompleteRef.current(level, earnedStars, scoreEarned);
              return;
            }
          } else if (now > s.invulnerableUntil) {
            item.taken = true;
            s.lives -= 1;
            setLives(s.lives);
            s.invulnerableUntil = now + 1100;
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

      s.items = s.items.filter((i) => i.x > -40 && !i.taken);

      // Draw Curileta avatar inside golden ring (flicker slightly when invulnerable)
      const isInvulnerable = now < s.invulnerableUntil;
      if (!isInvulnerable || Math.floor(now / 100) % 2 === 0) {
        const avatar = avatarImgRef.current;
        const py = s.playerY;
        ctx.save();
        ctx.beginPath();
        ctx.arc(PLAYER_X, py, PLAYER_RADIUS + 3, 0, Math.PI * 2);
        ctx.fillStyle = isInvulnerable ? '#FCA5A5' : '#FCD34D';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(PLAYER_X, py, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.clip();
        if (avatar && avatar.complete && avatar.naturalWidth > 0) {
          ctx.drawImage(avatar, PLAYER_X - PLAYER_RADIUS, py - PLAYER_RADIUS, PLAYER_RADIUS * 2, PLAYER_RADIUS * 2);
        } else {
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(PLAYER_X - PLAYER_RADIUS, py - PLAYER_RADIUS, PLAYER_RADIUS * 2, PLAYER_RADIUS * 2);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      surface.dispose();
    };
  }, [difficulty, level, maxLives, paused, profile.speedMultiplier, status]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Curileta’s Flight · Level ${level}` : `Vuelo de Curileta · Nivel ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? `Collect ${targetCount} letters (✉️) and avoid storm clouds (⛈️)! You have 3 hearts.`
              : `¡Recoge ${targetCount} cartas (✉️) y esquiva nubes (⛈️)! Tienes 3 corazones.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: Math.min(unlockedLevel, TOTAL_LEVELS) }, (_, i) => i + 1).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => startLevel(lvl)}
              className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                lvl === level
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'bg-white/10 text-white hover:bg-white/20'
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
          { visual: '⌨️👆', labelEs: 'Pulsa Espacio, Flecha arriba o toca la pantalla para subir.', labelEn: 'Press Space, Up arrow, or tap the screen to fly up.' },
          { visual: '✉️', labelEs: 'Atrapa las cartas doradas para sumar puntos.', labelEn: 'Catch the golden letters to score points.' },
          { visual: '⛈️❤️', labelEs: 'Esquiva las nubes de tormenta para cuidar tus 3 corazones.', labelEn: 'Dodge storm clouds to protect your 3 hearts.' },
        ]}
        parentGuide={{
          ageEs: '5 a 12 años.',
          ageEn: 'Ages 5 to 12.',
          skillEs: 'Coordinación ojo-mano, reflejos suaves y anticipación espacial.',
          skillEn: 'Hand-eye coordination, gentle reflexes, and spatial anticipation.',
          tipEs: 'En tablet o móvil pueden usar el botón grande «Subir / Volar» debajo de la pantalla; en ordenador basta con dar toques cortos a la barra espaciadora.',
          tipEn: 'On mobile or tablet they can use the large “Fly Up” button below the screen; on a computer, short taps on Spacebar work best.',
        }}
      />

      <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0d2219] shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200">
          <span>✉️ {collected} / {targetCount}</span>
          <span aria-label={isEn ? `${lives} lives left` : `${lives} vidas restantes`}>
            {Array.from({ length: 3 }, (_, i) => (i < lives ? '❤️' : '🤍')).join(' ')}
          </span>
          <span>{isEn ? 'Speed' : 'Velocidad'}: {level}x</span>
        </div>

        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => {
            e.preventDefault();
            flap();
          }}
          className="h-auto w-full touch-none cursor-pointer select-none"
        />

        {status === 'playing' && (
          <div className="flex items-center justify-center border-t border-white/10 bg-[#091913] p-3.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                flap();
              }}
              className="inline-flex min-h-16 w-full max-w-md items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-300/40 bg-emerald-500 px-8 text-base font-bold text-slate-950 shadow-lg active:scale-95 hover:bg-emerald-400"
            >
              <ArrowUp className="h-6 w-6 stroke-[2.5]" />
              {isEn ? 'Fly Up (Space / Tap)' : 'Subir / Volar (Espacio / Tocar)'}
            </button>
          </div>
        )}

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
                  {isEn ? 'All 3 hearts used! Try again.' : '¡Se acabaron los 3 corazones! Inténtalo otra vez.'}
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
