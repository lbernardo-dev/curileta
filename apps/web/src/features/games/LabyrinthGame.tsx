'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles, Star } from 'lucide-react';
import { playLevelUp, playSparkle, playTap } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface LabyrinthGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
}

interface MazeLevelData {
  size: number;
  grid: number[][];
  stars: Array<{ r: number; c: number }>;
}

const LEVEL_SIZES = [7, 9, 11, 13, 13, 15];

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateMaze(level: number): MazeLevelData {
  const size = LEVEL_SIZES[Math.min(level - 1, LEVEL_SIZES.length - 1)];
  const rand = seededRandom(level * 9173 + 41);
  const grid = Array.from({ length: size }, () => Array(size).fill(1));
  const dirs = [[0, 2], [2, 0], [0, -2], [-2, 0]];

  function carve(r: number, c: number) {
    grid[r][c] = 0;
    const shuffled = [...dirs].sort(() => rand() - 0.5);
    for (const [dr, dc] of shuffled) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1) {
        grid[r + dr / 2][c + dc / 2] = 0;
        carve(nr, nc);
      }
    }
  }

  carve(1, 1);
  grid[size - 2][size - 2] = 0;

  const openCells: Array<{ r: number; c: number }> = [];
  for (let r = 1; r < size - 1; r++) {
    for (let c = 1; c < size - 1; c++) {
      if (grid[r][c] === 0 && !(r === 1 && c === 1) && !(r === size - 2 && c === size - 2)) {
        openCells.push({ r, c });
      }
    }
  }

  const starCount = Math.min(3, Math.max(1, Math.floor(openCells.length / 6)));
  const stars: Array<{ r: number; c: number }> = [];
  const step = Math.max(1, Math.floor(openCells.length / (starCount + 1)));
  for (let i = 1; i <= starCount; i++) {
    const cell = openCells[Math.min(openCells.length - 1, i * step)];
    if (cell) stars.push(cell);
  }

  return { size, grid, stars };
}

export function LabyrinthGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: LabyrinthGameProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVEL_SIZES.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const maze = useMemo(() => generateMaze(level), [level]);
  const [pos, setPos] = useState({ r: 1, c: 1 });
  const [collectedStars, setCollectedStars] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const resetLevel = useCallback((targetLevel: number) => {
    setLevel(targetLevel);
    setPos({ r: 1, c: 1 });
    setCollectedStars([]);
    setMoves(0);
    setWon(false);
  }, []);

  const moveBy = useCallback(
    (dr: number, dc: number) => {
      if (won) return;
      const nr = pos.r + dr;
      const nc = pos.c + dc;
      if (nr < 0 || nr >= maze.size || nc < 0 || nc >= maze.size) return;
      if (maze.grid[nr][nc] === 1) return;

      playTap();
      const nextMoves = moves + 1;
      setPos({ r: nr, c: nc });
      setMoves(nextMoves);

      const starKey = `${nr},${nc}`;
      let nextStars = collectedStars;
      if (maze.stars.some((s) => s.r === nr && s.c === nc) && !collectedStars.includes(starKey)) {
        nextStars = [...collectedStars, starKey];
        setCollectedStars(nextStars);
        playSparkle();
      }

      if (nr === maze.size - 2 && nc === maze.size - 2) {
        setWon(true);
        playLevelUp();
        const earnedStars = nextStars.length >= maze.stars.length ? 3 : nextStars.length >= 1 ? 2 : 1;
        const score = level * 120 + nextStars.length * 50 + Math.max(20, 120 - nextMoves);
        onLevelComplete(level, earnedStars, score);
      }
    },
    [won, pos, maze, moves, collectedStars, level, onLevelComplete],
  );

  const moveToStraightCell = useCallback(
    (targetR: number, targetC: number) => {
      if (won) return;
      if (targetR === pos.r && targetC === pos.c) return;
      if (targetR !== pos.r && targetC !== pos.c) return;

      const dr = Math.sign(targetR - pos.r);
      const dc = Math.sign(targetC - pos.c);
      const steps = Math.max(Math.abs(targetR - pos.r), Math.abs(targetC - pos.c));

      let r = pos.r;
      let c = pos.c;
      let nextStars = collectedStars;
      let moved = 0;

      for (let i = 0; i < steps; i++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= maze.size || nc < 0 || nc >= maze.size) break;
        if (maze.grid[nr][nc] === 1) break;
        r = nr;
        c = nc;
        moved += 1;

        const starKey = `${r},${c}`;
        if (maze.stars.some((s) => s.r === r && s.c === c) && !nextStars.includes(starKey)) {
          nextStars = [...nextStars, starKey];
          playSparkle();
        }
        if (r === maze.size - 2 && c === maze.size - 2) break;
      }

      if (moved === 0) return;

      playTap();
      const nextMoves = moves + moved;
      setPos({ r, c });
      setMoves(nextMoves);
      if (nextStars !== collectedStars) setCollectedStars(nextStars);

      if (r === maze.size - 2 && c === maze.size - 2) {
        setWon(true);
        playLevelUp();
        const earnedStars = nextStars.length >= maze.stars.length ? 3 : nextStars.length >= 1 ? 2 : 1;
        const score = level * 120 + nextStars.length * 50 + Math.max(20, 120 - nextMoves);
        onLevelComplete(level, earnedStars, score);
      }
    },
    [won, pos, maze, moves, collectedStars, level, onLevelComplete],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
        event.preventDefault();
        moveBy(-1, 0);
      } else if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') {
        event.preventDefault();
        moveBy(1, 0);
      } else if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
        event.preventDefault();
        moveBy(0, -1);
      } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
        event.preventDefault();
        moveBy(0, 1);
      } else if (event.key.toLowerCase() === 'r') {
        resetLevel(level);
      } else if ((event.key === 'Enter' || event.key === ' ') && won && level < totalLevels) {
        event.preventDefault();
        resetLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveBy, resetLevel, level, won, totalLevels]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Forest Maze · Level ${level}/${totalLevels}` : `Laberinto del Bosque · Nivel ${level}/${totalLevels}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn
              ? 'Guide Curileta to Pompón using Arrow keys, WASD, or tapping the path.'
              : 'Lleva a Curileta hasta Pompón usando las flechas del teclado, WASD o tocando el camino.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: totalLevels }, (_, i) => i + 1).map((lvl) => {
            const locked = lvl > unlockedLevel;
            return (
              <button
                key={lvl}
                type="button"
                disabled={locked}
                onClick={() => resetLevel(lvl)}
                className={`h-10 w-10 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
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

      <GameGuidePanel
        locale={locale}
        steps={[
          { visual: '⌨️👆', labelEs: 'Usa las flechas, WASD o toca cualquier casilla del pasillo.', labelEn: 'Use Arrow keys, WASD, or tap any cell along an open path.' },
          { visual: '⭐', labelEs: 'Recoge las estrellas doradas del camino para sumar más puntos.', labelEn: 'Collect golden stars along the way for bonus points.' },
          { visual: '🦎❤️', labelEs: 'Lleva a Curileta hasta la salida donde espera Pompón.', labelEn: 'Guide Curileta to the exit where Pompón is waiting.' },
        ]}
        parentGuide={{
          ageEs: '4 a 10 años.',
          ageEn: 'Ages 4 to 10.',
          skillEs: 'Orientación espacial, planificación visual y resolución de problemas.',
          skillEn: 'Spatial orientation, visual planning, and problem solving.',
          tipEs: 'Si usan ratón o pantalla táctil, pueden tocar una casilla al final de un pasillo recto y Curileta avanzará hasta allí de golpe.',
          tipEn: 'With touch or mouse, they can tap the end of any straight corridor and Curileta will walk right there.',
        }}
      />

      <div className="grid items-center gap-6 lg:grid-cols-[1fr_15rem]">
        <div className="mx-auto w-full max-w-[560px] rounded-2xl border border-emerald-500/30 bg-[#0d2219] p-3.5 shadow-xl">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${maze.size}, minmax(0, 1fr))` }}
            role="grid"
            aria-label={isEn ? 'Maze board' : 'Tablero del laberinto'}
          >
            {maze.grid.map((row, r) =>
              row.map((cell, c) => {
                const isPlayer = pos.r === r && pos.c === c;
                const isGoal = r === maze.size - 2 && c === maze.size - 2;
                const hasStar = maze.stars.some((s) => s.r === r && s.c === c) && !collectedStars.includes(`${r},${c}`);
                const isAdjacent = Math.abs(pos.r - r) + Math.abs(pos.c - c) === 1 && cell === 0;
                const isStraightReachable = (() => {
                  if (cell !== 0 || (r === pos.r && c === pos.c) || (r !== pos.r && c !== pos.c)) return false;
                  const dr = Math.sign(r - pos.r);
                  const dc = Math.sign(c - pos.c);
                  let cr = pos.r + dr;
                  let cc = pos.c + dc;
                  while (cr !== r || cc !== c) {
                    if (maze.grid[cr][cc] === 1) return false;
                    cr += dr;
                    cc += dc;
                  }
                  return true;
                })();

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={!isStraightReachable}
                    onClick={() => {
                      if (isStraightReachable) moveToStraightCell(r, c);
                    }}
                    aria-label={`${r},${c}`}
                    className={`relative aspect-square flex items-center justify-center overflow-hidden rounded-md text-sm transition-colors ${
                      cell === 1
                        ? 'bg-[#1c4b37]'
                        : isPlayer
                          ? 'bg-amber-400/30 ring-2 ring-amber-300'
                          : isGoal
                            ? 'bg-emerald-500/30 ring-2 ring-emerald-400'
                            : isAdjacent
                              ? 'bg-[#163a2b] hover:bg-emerald-500/30 cursor-pointer'
                              : isStraightReachable
                                ? 'bg-[#122e22] hover:bg-emerald-500/20 cursor-pointer'
                                : 'bg-[#112a1f]'
                    }`}
                  >
                    {isPlayer && (
                      <Image
                        src="/images/characters/avatars/curileta.webp"
                        alt="Curileta"
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                    {!isPlayer && isGoal && (
                      <Image
                        src="/images/characters/avatars/pompon.webp"
                        alt="Pompón"
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                    {!isPlayer && !isGoal && hasStar ? '⭐' : null}
                  </button>
                );
              }),
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex w-full items-center justify-between text-xs font-semibold text-slate-300">
            <span>{isEn ? 'Moves' : 'Pasos'}: <strong className="text-white">{moves}</strong></span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Star className="h-3.5 w-3.5 fill-current" />
              {collectedStars.length}/{maze.stars.length}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div />
            <button type="button" onClick={() => moveBy(-1, 0)} aria-label="Arriba" className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow active:scale-95">
              <ArrowUp className="h-5 w-5" />
            </button>
            <div />
            <button type="button" onClick={() => moveBy(0, -1)} aria-label="Izquierda" className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow active:scale-95">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => moveBy(1, 0)} aria-label="Abajo" className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow active:scale-95">
              <ArrowDown className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => moveBy(0, 1)} aria-label="Derecha" className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow active:scale-95">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            {isEn ? 'Keyboard: Arrows / WASD · R: Restart' : 'Teclado: Flechas / WASD · R: Reiniciar'}
          </p>

          <button
            type="button"
            onClick={() => resetLevel(level)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Restart level' : 'Reiniciar nivel'}
          </button>

          {won && (
            <div className="w-full rounded-xl border border-amber-400/40 bg-amber-400/15 p-3 text-center">
              <p className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'You found Pompón!' : '¡Encontraste a Pompón!'}
              </p>
              {level < totalLevels && (
                <button
                  type="button"
                  onClick={() => resetLevel(level + 1)}
                  className="mt-2 w-full rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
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
