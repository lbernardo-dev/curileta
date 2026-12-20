'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GAME_MAX_LEVELS,
  MAX_PENDING_SCORES,
  createPendingScore,
  loadGamesProgress,
  saveGamesProgress,
  type Difficulty,
  type GameKey,
  type GamesProgressState,
  type LoadProgressWarning,
  type PendingScore,
  type SaveProgressError,
  type SaveProgressResult,
} from './gameProgress';
import { setGameAudioMuted } from './gameAudio';
import { applyDailyChallengeBonus } from './core/daily';

export type ScoreSyncOutcome =
  | 'synced'
  | 'offline'
  | 'network-error'
  | 'rate-limited'
  | 'rejected'
  | 'server-error'
  | 'nothing-pending';

export interface ScoreSyncStatus {
  gameKey: GameKey;
  outcome: ScoreSyncOutcome;
}

export interface LevelCompletionResult {
  saveResult: SaveProgressResult;
  pendingScore: PendingScore;
  isFinalLevel: boolean;
  dailyBonusStars: number;
}

export function useGamesProgress() {
  const [state, setState] = useState<GamesProgressState>(() => loadGamesProgress(null).state);
  const [hydrated, setHydrated] = useState(false);
  const [loadWarning, setLoadWarning] = useState<LoadProgressWarning | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<SaveProgressError | null>(null);
  const [savingScore, setSavingScore] = useState(false);
  const [lastSync, setLastSync] = useState<ScoreSyncStatus | null>(null);

  const stateRef = useRef(state);
  const mountedRef = useRef(true);
  const syncingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const apply = useCallback((updater: (current: GamesProgressState) => GamesProgressState): SaveProgressResult => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    const result = saveGamesProgress(next);
    if (result.ok) {
      setSaveStatus('saved');
      setSaveError(null);
    } else {
      setSaveStatus('error');
      setSaveError(result.error);
    }
    return result;
  }, []);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (!mountedRef.current) return;
      const result = loadGamesProgress();
      stateRef.current = result.state;
      setState(result.state);
      setGameAudioMuted(result.state.audioMuted);
      setLoadWarning(result.warning ?? null);
      setHydrated(true);

      if (result.source === 'initial') {
        const initialSave = saveGamesProgress(result.state);
        if (initialSave.ok) {
          setSaveStatus('saved');
          setSaveError(null);
        } else {
          setSaveStatus('error');
          setSaveError(initialSave.error);
        }
      } else if (result.source === 'migrated-v1' && result.warning === 'legacy-migration-save-failed') {
        setSaveStatus('error');
        setSaveError('verification-failed');
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const flushPendingScores = useCallback(async (showEmptyStatus = false) => {
    if (syncingRef.current) return;
    if (stateRef.current.pendingScores.length === 0) {
      if (showEmptyStatus && mountedRef.current) {
        setLastSync({ gameKey: 'labyrinth', outcome: 'nothing-pending' });
      }
      return;
    }

    syncingRef.current = true;
    if (mountedRef.current) setSavingScore(true);

    try {
      while (mountedRef.current) {
        const pending = stateRef.current.pendingScores[0];
        if (!pending) break;

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setLastSync({ gameKey: pending.gameKey, outcome: 'offline' });
          break;
        }

        const current = stateRef.current;
        let response: Response;
        try {
          response = await fetch('/api/games/scores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gameKey: pending.gameKey,
              nickname: current.nickname || 'Explorador',
              score: pending.score,
              level: pending.level,
              difficulty: pending.difficulty,
              stars: pending.stars,
              playerId: current.playerId,
              clientScoreId: pending.id,
            }),
          });
        } catch {
          apply((latest) => ({
            ...latest,
            pendingScores: latest.pendingScores.map((item) =>
              item.id === pending.id
                ? { ...item, attempts: item.attempts + 1, lastError: 'network-error' }
                : item,
            ),
          }));
          if (mountedRef.current) setLastSync({ gameKey: pending.gameKey, outcome: 'network-error' });
          break;
        }

        let data: { saved?: boolean } | null = null;
        try {
          data = (await response.json()) as { saved?: boolean };
        } catch {
          data = null;
        }

        if (!mountedRef.current) break;

        if (response.ok && data?.saved === true) {
          apply((latest) => ({
            ...latest,
            pendingScores: latest.pendingScores.filter((item) => item.id !== pending.id),
          }));
          setLastSync({ gameKey: pending.gameKey, outcome: 'synced' });
          continue;
        }

        const outcome: ScoreSyncOutcome =
          response.status === 429 ? 'rate-limited' : response.status === 400 ? 'rejected' : 'server-error';
        apply((latest) => ({
          ...latest,
          pendingScores: latest.pendingScores.map((item) =>
            item.id === pending.id
              ? { ...item, attempts: item.attempts + 1, lastError: outcome }
              : item,
          ),
        }));
        setLastSync({ gameKey: pending.gameKey, outcome });
        break;
      }
    } finally {
      syncingRef.current = false;
      if (mountedRef.current) setSavingScore(false);
    }
  }, [apply]);

  useEffect(() => {
    if (!hydrated) return;
    if (stateRef.current.pendingScores.length > 0) void flushPendingScores(false);
  }, [hydrated, flushPendingScores]);

  useEffect(() => {
    const handleOnline = () => {
      if (stateRef.current.pendingScores.length > 0) void flushPendingScores(false);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushPendingScores]);

  const setNickname = useCallback((nickname: string) => {
    return apply((current) => ({ ...current, nickname: nickname.slice(0, 24) }));
  }, [apply]);

  const toggleMute = useCallback(() => {
    const result = apply((current) => ({ ...current, audioMuted: !current.audioMuted }));
    setGameAudioMuted(stateRef.current.audioMuted);
    return result;
  }, [apply]);

  const setDifficulty = useCallback((gameKey: GameKey, difficulty: Difficulty) => {
    return apply((current) => ({
      ...current,
      games: {
        ...current.games,
        [gameKey]: {
          ...current.games[gameKey],
          difficulty,
        },
      },
    }));
  }, [apply]);

  const toggleFavorite = useCallback((gameKey: GameKey) => {
    return apply((current) => {
      const exists = current.favorites.includes(gameKey);
      const favorites = exists
        ? current.favorites.filter((item) => item !== gameKey)
        : [...current.favorites, gameKey];
      return { ...current, favorites };
    });
  }, [apply]);

  const markGamePlayed = useCallback((gameKey: GameKey) => {
    return apply((current) => {
      if (current.lastPlayed[0] === gameKey) return current;
      const lastPlayed = [gameKey, ...current.lastPlayed.filter((item) => item !== gameKey)].slice(0, 6);
      return { ...current, lastPlayed };
    });
  }, [apply]);

  const setAutoAdvance = useCallback((enabled: boolean) => {
    return apply((current) => ({ ...current, autoAdvance: enabled }));
  }, [apply]);

  const markGuideSeen = useCallback((gameKey: GameKey) => {
    return apply((current) => {
      if (current.seenGuides.includes(gameKey)) return current;
      return { ...current, seenGuides: [...current.seenGuides, gameKey] };
    });
  }, [apply]);

  const recordLevelComplete = useCallback((
    gameKey: GameKey,
    level: number,
    stars: number,
    scoreEarned: number,
  ): LevelCompletionResult => {
    const maxLevels = GAME_MAX_LEVELS[gameKey];
    const difficulty = stateRef.current.games[gameKey].difficulty;
    const pendingScore = createPendingScore({
      gameKey,
      level,
      stars,
      score: scoreEarned,
      difficulty,
    });

    let dailyBonusStars = 0;
    const saveResult = apply((current) => {
      const entry = current.games[gameKey];
      const prevStars = entry.starsByLevel[level] || 0;
      const nextUnlocked = Math.min(maxLevels, Math.max(entry.unlockedLevel, level + 1));
      const daily = applyDailyChallengeBonus(current, gameKey);
      dailyBonusStars = daily.awarded;
      return {
        ...daily.state,
        games: {
          ...current.games,
          [gameKey]: {
            ...entry,
            unlockedLevel: nextUnlocked,
            bestScore: Math.max(entry.bestScore, scoreEarned),
            starsByLevel: {
              ...entry.starsByLevel,
              [level]: Math.max(prevStars, stars),
            },
          },
        },
        pendingScores: [...current.pendingScores, pendingScore].slice(-MAX_PENDING_SCORES),
      };
    });

    return {
      saveResult,
      pendingScore,
      isFinalLevel: level >= maxLevels,
      dailyBonusStars,
    };
  }, [apply]);

  const retryLocalSave = useCallback(() => {
    const result = saveGamesProgress(stateRef.current);
    if (result.ok) {
      setSaveStatus('saved');
      setSaveError(null);
    } else {
      setSaveStatus('error');
      setSaveError(result.error);
    }
    return result;
  }, []);

  return {
    state,
    hydrated,
    loadWarning,
    saveStatus,
    saveError,
    savingScore,
    lastSync,
    setNickname,
    toggleMute,
    setDifficulty,
    toggleFavorite,
    markGamePlayed,
    setAutoAdvance,
    markGuideSeen,
    recordLevelComplete,
    retryLocalSave,
    flushPendingScores,
  };
}
