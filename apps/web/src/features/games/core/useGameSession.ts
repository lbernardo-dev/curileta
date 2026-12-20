'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Difficulty } from '../gameProgress';
import { getDifficultyProfile, type DifficultyProfile } from './difficulty';
import { calculateLevelScore, calculateLevelStars } from './scoring';
import { GameTimer } from './timer';
import type { GameHudState, LevelFailReason } from './types';

export interface UseGameSessionOptions {
  level: number;
  difficulty?: Difficulty;
  paused?: boolean;
  /** Base time in seconds for Adventurer; scaled by difficulty.timeMultiplier. */
  baseTimeSeconds?: number;
  /** Whether this game enforces a timer when difficulty.timedByDefault is true. */
  supportsTimer?: boolean;
  /** Whether this game uses lives. */
  supportsLives?: boolean;
  /** Optional custom starting lives override. */
  maxLivesOverride?: number;
  /** Stop timer & inputs once the round has finished (won or failed). */
  finished?: boolean;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
  onLevelFail?: (reason: LevelFailReason) => void;
  onHudUpdate?: (hud: GameHudState) => void;
}

export interface GameSessionControls {
  profile: DifficultyProfile;
  lives: number;
  maxLives: number;
  mistakes: number;
  timeRemainingMs: number | null;
  timed: boolean;
  failedReason: LevelFailReason | null;
  recordMistake: (options?: { costLife?: boolean }) => { remainingLives: number; failed: boolean };
  loseLife: () => { remainingLives: number; failed: boolean };
  finishLevel: (options?: {
    basePoints?: number;
    bonusObjectives?: number;
    bonusCompleted?: boolean;
  }) => { stars: 1 | 2 | 3; scoreEarned: number };
  resetSession: () => void;
}

export function useGameSession(options: UseGameSessionOptions): GameSessionControls {
  const difficulty: Difficulty = options.difficulty ?? 'explorer';
  const profile = useMemo(() => getDifficultyProfile(difficulty), [difficulty]);
  const supportsLives = options.supportsLives ?? true;
  const maxLives = supportsLives ? (options.maxLivesOverride ?? profile.lives) : 0;
  const timed = Boolean(options.supportsTimer && profile.timedByDefault && (options.baseTimeSeconds ?? 0) > 0);
  const durationSeconds = timed
    ? Math.max(15, Math.round((options.baseTimeSeconds ?? 60) * profile.timeMultiplier))
    : 0;

  const sessionKey = `${options.level}:${difficulty}:${maxLives}:${timed ? durationSeconds : 0}`;

  const [lives, setLives] = useState<number>(maxLives);
  const [mistakes, setMistakes] = useState<number>(0);
  const [failedReason, setFailedReason] = useState<LevelFailReason | null>(null);
  const [timeRemainingMs, setTimeRemainingMs] = useState<number | null>(timed ? durationSeconds * 1000 : null);
  const [round, setRound] = useState(0);
  const [prevSessionKey, setPrevSessionKey] = useState(sessionKey);

  // Reset visible state during render when the level or difficulty changes,
  // instead of triggering a synchronous setState inside an effect.
  if (prevSessionKey !== sessionKey) {
    setPrevSessionKey(sessionKey);
    setLives(maxLives);
    setMistakes(0);
    setFailedReason(null);
    setTimeRemainingMs(timed ? durationSeconds * 1000 : null);
  }

  const livesRef = useRef(lives);
  const mistakesRef = useRef(mistakes);
  const failedRef = useRef<LevelFailReason | null>(failedReason);
  const completedRef = useRef(false);
  const timerRef = useRef<GameTimer | null>(null);

  const onLevelFailRef = useRef(options.onLevelFail);
  const onLevelCompleteRef = useRef(options.onLevelComplete);
  const onHudUpdateRef = useRef(options.onHudUpdate);

  useEffect(() => {
    onLevelFailRef.current = options.onLevelFail;
    onLevelCompleteRef.current = options.onLevelComplete;
    onHudUpdateRef.current = options.onHudUpdate;
  }, [options.onLevelFail, options.onLevelComplete, options.onHudUpdate]);

  // Recreate refs and timer whenever a new round starts (new level, difficulty
  // change, or manual retry via resetSession).
  useEffect(() => {
    livesRef.current = maxLives;
    mistakesRef.current = 0;
    failedRef.current = null;
    completedRef.current = false;

    if (timed) {
      const nextTimer = new GameTimer(durationSeconds);
      nextTimer.start();
      timerRef.current = nextTimer;
    } else {
      timerRef.current = null;
    }
  }, [sessionKey, round, maxLives, timed, durationSeconds]);

  const resetSession = useCallback(() => {
    livesRef.current = maxLives;
    mistakesRef.current = 0;
    failedRef.current = null;
    completedRef.current = false;
    setLives(maxLives);
    setMistakes(0);
    setFailedReason(null);
    setTimeRemainingMs(timed ? durationSeconds * 1000 : null);
    setRound((value) => value + 1);
  }, [durationSeconds, maxLives, timed]);

  useEffect(() => {
    if (!timed) return;
    const timer = timerRef.current;
    if (!timer) return;
    if (options.paused || options.finished || failedRef.current || completedRef.current) {
      timer.pause();
      return;
    }
    timer.resume();
    const intervalId = window.setInterval(() => {
      const activeTimer = timerRef.current;
      if (!activeTimer) return;
      const snapshot = activeTimer.getSnapshot();
      setTimeRemainingMs(snapshot.remainingMs);
      if (snapshot.isExpired && !failedRef.current && !completedRef.current) {
        failedRef.current = 'timeout';
        setFailedReason('timeout');
        onLevelFailRef.current?.('timeout');
      }
    }, 250);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [options.finished, options.paused, timed, sessionKey, round]);

  useEffect(() => {
    onHudUpdateRef.current?.({
      lives: supportsLives ? lives : undefined,
      maxLives: supportsLives ? maxLives : undefined,
      timeRemainingMs,
    });
  }, [lives, maxLives, supportsLives, timeRemainingMs]);

  const loseLife = useCallback(() => {
    if (!supportsLives || failedRef.current || completedRef.current) {
      return { remainingLives: livesRef.current, failed: Boolean(failedRef.current) };
    }
    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLives(nextLives);
    if (nextLives <= 0) {
      failedRef.current = 'lives';
      setFailedReason('lives');
      onLevelFailRef.current?.('lives');
      return { remainingLives: 0, failed: true };
    }
    return { remainingLives: nextLives, failed: false };
  }, [supportsLives]);

  const recordMistake = useCallback(
    (mistakeOptions?: { costLife?: boolean }) => {
      if (failedRef.current || completedRef.current) {
        return { remainingLives: livesRef.current, failed: Boolean(failedRef.current) };
      }
      const nextMistakes = mistakesRef.current + 1;
      mistakesRef.current = nextMistakes;
      setMistakes(nextMistakes);
      const shouldCostLife = mistakeOptions?.costLife ?? supportsLives;
      if (shouldCostLife && nextMistakes > profile.errorTolerance) {
        return loseLife();
      }
      return { remainingLives: livesRef.current, failed: false };
    },
    [loseLife, profile.errorTolerance, supportsLives],
  );

  const finishLevel = useCallback(
    (finishOptions?: { basePoints?: number; bonusObjectives?: number; bonusCompleted?: boolean }) => {
      if (completedRef.current) {
        return { stars: 1 as const, scoreEarned: 10 };
      }
      completedRef.current = true;
      timerRef.current?.pause();
      const snapshot = timerRef.current?.getSnapshot();
      const timeRemainingRatio =
        snapshot && snapshot.durationMs > 0 ? snapshot.remainingMs / snapshot.durationMs : 0;
      const stars = calculateLevelStars({
        mistakes: mistakesRef.current,
        difficulty,
        bonusCompleted: finishOptions?.bonusCompleted,
      });
      const scoreEarned = calculateLevelScore({
        level: options.level,
        basePoints: finishOptions?.basePoints,
        mistakes: mistakesRef.current,
        bonusObjectives: finishOptions?.bonusObjectives,
        difficulty,
        timeRemainingRatio,
      });
      onLevelCompleteRef.current(options.level, stars, scoreEarned);
      return { stars, scoreEarned };
    },
    [difficulty, options.level],
  );

  return {
    profile,
    lives,
    maxLives,
    mistakes,
    timeRemainingMs,
    timed,
    failedReason,
    recordMistake,
    loseLife,
    finishLevel,
    resetSession,
  };
}
