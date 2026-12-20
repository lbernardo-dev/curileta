'use client';

import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from 'react';
import type { Locale } from '@curileta/i18n';
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowsIn,
  ArrowsOut,
  Clock,
  Heart,
  Pause,
  Play,
  SpeakerHigh,
  SpeakerSlash,
  Star,
  Trophy,
  WarningCircle,
} from '@phosphor-icons/react';
import { ConfettiCelebration } from './ConfettiCelebration';
import { LevelCompleteToast } from './LevelCompleteToast';
import { StyledSelect } from './core/StyledSelect';
import { ACHIEVEMENTS, getUnlockedAchievementIds } from './core/achievements';
import { hashStringToSeed } from './core/seededRandom';
import { formatTimerSeconds } from './core/timer';
import type { GameComponentProps, GameHudState, LevelFailReason } from './core/types';
import { DIFFICULTY_LABELS, GAME_CATALOG_BY_KEY } from './gameCatalog';
import {
  DIFFICULTIES,
  type GameKey,
  type LoadProgressWarning,
  type SaveProgressError,
} from './gameProgress';
import { useGamesProgress, type ScoreSyncOutcome } from './useGamesProgress';


function subscribeFullscreen(callback: () => void) {
  if (typeof document === 'undefined') return () => undefined;
  document.addEventListener('fullscreenchange', callback);
  return () => document.removeEventListener('fullscreenchange', callback);
}

function getFullscreenEnabled() {
  return typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);
}

function getFullscreenElement() {
  return typeof document !== 'undefined' ? document.fullscreenElement : null;
}

function GameLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 py-4">
      <div className="h-7 w-2/3 animate-pulse rounded-xl bg-white/10" />
      <div className="h-4 w-1/2 animate-pulse rounded-lg bg-white/10" />
      <div className="h-64 w-full animate-pulse rounded-2xl bg-white/10 sm:h-80" />
      <span className="sr-only">Cargando juego…</span>
    </div>
  );
}

const GAME_COMPONENTS: Record<GameKey, ComponentType<GameComponentProps>> = {
  labyrinth: dynamic(() => import('./LabyrinthGame').then((m) => m.LabyrinthGame), { ssr: false, loading: GameLoading }),
  tracing: dynamic(() => import('./TracingGame').then((m) => m.TracingGame), { ssr: false, loading: GameLoading }),
  words: dynamic(() => import('./WordSentenceGame').then((m) => m.WordSentenceGame), { ssr: false, loading: GameLoading }),
  'colors-numbers': dynamic(() => import('./ColorsNumbersGame').then((m) => m.ColorsNumbersGame), { ssr: false, loading: GameLoading }),
  geography: dynamic(() => import('./GeographyGame').then((m) => m.GeographyGame), { ssr: false, loading: GameLoading }),
  arcade: dynamic(() => import('./ArcadeFlightGame').then((m) => m.ArcadeFlightGame), { ssr: false, loading: GameLoading }),
  memory: dynamic(() => import('./MemoryGame').then((m) => m.MemoryGame), { ssr: false, loading: GameLoading }),
  music: dynamic(() => import('./MusicSimonGame').then((m) => m.MusicSimonGame), { ssr: false, loading: GameLoading }),
  pattern: dynamic(() => import('./PatternGame').then((m) => m.PatternGame), { ssr: false, loading: GameLoading }),
  shadows: dynamic(() => import('./ShadowsGame').then((m) => m.ShadowsGame), { ssr: false, loading: GameLoading }),
  catch: dynamic(() => import('./CatchGame').then((m) => m.CatchGame), { ssr: false, loading: GameLoading }),
  'math-visual': dynamic(() => import('./MathVisualGame').then((m) => m.MathVisualGame), { ssr: false, loading: GameLoading }),
};

function localSaveErrorText(error: SaveProgressError, isEn: boolean): string {
  if (error === 'quota') {
    return isEn
      ? 'Storage is full. Free some space to keep saving progress on this device.'
      : 'El almacenamiento del navegador está lleno. Libera espacio para seguir guardando el progreso en este dispositivo.';
  }
  return isEn
    ? 'Progress could not be saved on this device. Check private browsing or available storage, then retry.'
    : 'No se pudo guardar el progreso en este dispositivo. Revisa la navegación privada o el espacio disponible y vuelve a intentarlo.';
}

function loadWarningText(warning: LoadProgressWarning, isEn: boolean): string {
  if (warning === 'corrupt-data') {
    return isEn
      ? 'Saved progress could not be read. A recovery copy was kept and a clean profile was started.'
      : 'No se pudo leer el progreso guardado. Se conservó una copia de recuperación y se inició un perfil limpio.';
  }
  if (warning === 'legacy-migration-save-failed') {
    return isEn
      ? 'Progress from the previous version was loaded, but it could not be written in the new format yet.'
      : 'Se cargó el progreso de la versión anterior, pero aún no se pudo escribir en el formato nuevo.';
  }
  return isEn
    ? 'Local storage is not available in this browser. Progress will last only until you close the page.'
    : 'El almacenamiento local no está disponible en este navegador. El progreso solo durará hasta cerrar la página.';
}

function syncMessage(outcome: ScoreSyncOutcome, isEn: boolean): { tone: 'success' | 'error' | 'info'; text: string } {
  switch (outcome) {
    case 'synced':
      return {
        tone: 'success',
        text: isEn ? 'Score saved to the public leaderboard.' : 'Puntuación guardada en la tabla pública.',
      };
    case 'offline':
      return {
        tone: 'error',
        text: isEn
          ? 'No connection. Your score stays pending and will retry when you are back online.'
          : 'Sin conexión. Tu puntuación queda pendiente y se reintentará cuando vuelvas a estar en línea.',
      };
    case 'network-error':
      return {
        tone: 'error',
        text: isEn
          ? 'Could not reach the leaderboard. Your score is still saved on this device and queued.'
          : 'No se pudo conectar con la tabla. Tu puntuación sigue guardada en este dispositivo y en cola.',
      };
    case 'rate-limited':
      return {
        tone: 'error',
        text: isEn
          ? 'Saved too recently. Wait a few seconds and retry; your score is still queued.'
          : 'Se guardó hace muy poco. Espera unos segundos y reintenta; tu puntuación sigue en cola.',
      };
    case 'rejected':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard rejected this score. It remains queued on this device.'
          : 'La tabla rechazó esta puntuación. Sigue en cola en este dispositivo.',
      };
    case 'server-error':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard did not confirm the save. Your score is still on this device and queued to retry.'
          : 'La tabla no confirmó el guardado. Tu puntuación sigue en este dispositivo y en cola para reintentar.',
      };
    case 'nothing-pending':
      return {
        tone: 'info',
        text: isEn ? 'There are no pending scores to send.' : 'No hay puntuaciones pendientes por enviar.',
      };
  }
}

export function ImmersiveGamePlayer({ gameId, locale }: { gameId: GameKey; locale: Locale }) {
  const isEn = locale === 'en';
  const catalog = GAME_CATALOG_BY_KEY[gameId];
  const gameTitle = isEn ? catalog.titleEn : catalog.titleEs;
  const {
    state,
    hydrated,
    loadWarning,
    saveStatus,
    saveError,
    savingScore,
    lastSync,
    toggleMute,
    setDifficulty,
    markGamePlayed,
    setAutoAdvance,
    recordLevelComplete,
    retryLocalSave,
    flushPendingScores,
  } = useGamesProgress();

  const [celebrating, setCelebrating] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sessionLevel, setSessionLevel] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const rawLevel = new URLSearchParams(window.location.search).get('level');
    if (!rawLevel) return null;
    const parsed = Number.parseInt(rawLevel, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
  });
  const [attemptCount, setAttemptCount] = useState(0);
  const [hudState, setHudState] = useState<GameHudState | null>(null);
  const [failureInfo, setFailureInfo] = useState<{ level: number; reason: LevelFailReason } | null>(null);
  const [completionInfo, setCompletionInfo] = useState<{
    level: number;
    nextLevel: number;
    stars: number;
    scoreEarned: number;
    achievementTitle: string | null;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const unlockedSnapshotRef = useRef<Set<string> | null>(null);
  const canFullscreen = useSyncExternalStore(subscribeFullscreen, getFullscreenEnabled, () => false);
  const fullscreenElement = useSyncExternalStore(subscribeFullscreen, getFullscreenElement, () => null);
  const isFullscreen = Boolean(fullscreenElement && fullscreenElement.id === 'immersive-game-root');

  const entry = state.games[gameId];
  const requestedLevel = sessionLevel !== null && sessionLevel <= entry.unlockedLevel ? sessionLevel : null;
  const activeLevel = Math.max(1, Math.min(catalog.levels, requestedLevel ?? entry.unlockedLevel));
  const pendingForGame = state.pendingScores.filter((item) => item.gameKey === gameId).length;
  const gameStars = Object.values(entry.starsByLevel).reduce((sum, value) => sum + value, 0);
  const levelSeed = hashStringToSeed(`${gameId}:${activeLevel}:${entry.difficulty}:${attemptCount}`);

  useEffect(() => {
    if (!hydrated) return;
    markGamePlayed(gameId);
    if (unlockedSnapshotRef.current === null) {
      unlockedSnapshotRef.current = new Set(getUnlockedAchievementIds(state));
    }
  }, [hydrated, gameId, markGamePlayed, state]);

  useEffect(() => {
    const onKeyDownCapture = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (celebrating) return;
        event.preventDefault();
        event.stopPropagation();
        setPaused((current) => !current);
        return;
      }
      if (paused) {
        event.stopPropagation();
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !celebrating) setPaused(true);
    };
    window.addEventListener('keydown', onKeyDownCapture, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDownCapture, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [celebrating, paused]);

  useEffect(() => () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void rootRef.current?.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  const handleLevelComplete = useCallback(
    (level: number, stars: number, scoreEarned: number) => {
      const prevIds = unlockedSnapshotRef.current ?? new Set(getUnlockedAchievementIds(state));
      const result = recordLevelComplete(gameId, level, stars, scoreEarned);
      const simulatedStars = {
        ...state.games[gameId].starsByLevel,
        [level]: Math.max(state.games[gameId].starsByLevel[level] || 0, stars),
      };
      const simulatedState = {
        ...state,
        games: {
          ...state.games,
          [gameId]: {
            ...state.games[gameId],
            unlockedLevel: Math.min(catalog.levels, Math.max(state.games[gameId].unlockedLevel, level + 1)),
            bestScore: Math.max(state.games[gameId].bestScore, scoreEarned),
            starsByLevel: simulatedStars,
          },
        },
      };
      const nextIds = getUnlockedAchievementIds(simulatedState);
      const newlyUnlockedId = nextIds.find((id) => !prevIds.has(id)) ?? null;
      const newlyUnlocked = newlyUnlockedId ? ACHIEVEMENTS.find((item) => item.id === newlyUnlockedId) : null;
      unlockedSnapshotRef.current = new Set(nextIds);

      if (result.isFinalLevel) {
        setCelebrating(true);
      } else {
        setCompletionInfo({
          level,
          nextLevel: Math.min(catalog.levels, level + 1),
          stars,
          scoreEarned,
          achievementTitle: newlyUnlocked ? (isEn ? newlyUnlocked.titleEn : newlyUnlocked.titleEs) : null,
        });
      }
      void flushPendingScores();
    },
    [catalog.levels, flushPendingScores, gameId, isEn, recordLevelComplete, state],
  );

  const handleAdvanceLevel = useCallback(() => {
    setCompletionInfo((current) => {
      if (current && current.nextLevel > current.level) {
        setSessionLevel(current.nextLevel);
        setHudState(null);
        setFailureInfo(null);
      }
      return null;
    });
  }, []);

  const handleLevelFail = useCallback(
    (reason: LevelFailReason) => {
      setFailureInfo({ level: activeLevel, reason });
    },
    [activeLevel],
  );

  const handleRetryLevel = useCallback(() => {
    setFailureInfo(null);
    setHudState(null);
    setAttemptCount((count) => count + 1);
  }, []);

  const handleRestartLevel = useCallback(() => {
    setFailureInfo(null);
    setHudState(null);
    setPaused(false);
    setAttemptCount((count) => count + 1);
  }, []);

  const GameComponent = GAME_COMPONENTS[gameId];
  const syncInfo = lastSync && (lastSync.gameKey === gameId || lastSync.gameKey === null)
    ? syncMessage(lastSync.outcome, isEn)
    : null;

  return (
    <div id="immersive-game-root" ref={rootRef} className="relative flex min-h-dvh flex-col bg-[#07140f] text-white">
      <header className="sticky top-0 z-40 border-b border-[#1f3a2e] bg-[#0b1d16]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap sm:px-5">
          <Link
            href={`/${locale}/juegos`}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-[#2a4a3b] bg-[#10281e] px-3.5 text-sm font-bold text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 sm:px-4"
          >
            <ArrowLeft size={18} weight="bold" aria-hidden="true" />
            <span>{isEn ? 'Games' : 'Juegos'}</span>
          </Link>

          <div className="order-3 flex w-full min-w-0 items-baseline justify-between gap-2 border-t border-[#1f3a2e]/70 pt-1.5 sm:order-none sm:block sm:w-auto sm:flex-1 sm:border-t-0 sm:px-1 sm:pt-0">
            <h1 className="truncate font-display text-base font-bold sm:text-lg">{gameTitle}</h1>
            <p className="shrink-0 whitespace-nowrap text-xs font-semibold text-emerald-200/70">
              {isEn ? `Level ${activeLevel} of ${catalog.levels}` : `Nivel ${activeLevel} de ${catalog.levels}`}
            </p>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0">
            {hudState?.maxLives != null && hudState.maxLives > 0 && (
              <span
                className="inline-flex min-h-12 items-center gap-1 rounded-full bg-rose-500/15 px-3 text-sm font-bold text-rose-200"
                aria-label={isEn ? `${hudState.lives ?? 0} of ${hudState.maxLives} lives` : `${hudState.lives ?? 0} de ${hudState.maxLives} vidas`}
              >
                {Array.from({ length: hudState.maxLives }, (_, index) => (
                  <Heart
                    key={index}
                    size={16}
                    weight={index < (hudState.lives ?? 0) ? 'fill' : 'regular'}
                    className={index < (hudState.lives ?? 0) ? 'text-rose-400' : 'text-rose-400/35'}
                    aria-hidden="true"
                  />
                ))}
              </span>
            )}
            {hudState?.timeRemainingMs != null && (
              <span
                className={`inline-flex min-h-12 items-center gap-1.5 rounded-full px-3 text-sm font-bold tabular-nums ${
                  hudState.timeRemainingMs <= 10_000
                    ? 'bg-rose-500/20 text-rose-200'
                    : 'bg-sky-400/15 text-sky-200'
                }`}
                aria-label={isEn ? 'Time left' : 'Tiempo restante'}
              >
                <Clock size={16} weight="bold" aria-hidden="true" />
                {formatTimerSeconds(hudState.timeRemainingMs)}
              </span>
            )}
            <span className="inline-flex min-h-12 items-center gap-1 rounded-full bg-amber-400/15 px-3 text-sm font-bold text-amber-300">
              <Star size={16} weight="fill" aria-hidden="true" />
              {gameStars}
            </span>
            <span className="hidden min-h-12 items-center gap-1 rounded-full bg-white/5 px-3 text-sm font-bold text-slate-200 sm:inline-flex">
              <Trophy size={16} weight="fill" className="text-amber-400" aria-hidden="true" />
              {entry.bestScore}
            </span>
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={state.audioMuted}
              aria-label={state.audioMuted
                ? (isEn ? 'Turn game sound on' : 'Activar sonido del juego')
                : (isEn ? 'Turn game sound off' : 'Silenciar sonido del juego')}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] bg-[#10281e] text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              {state.audioMuted ? <SpeakerSlash size={20} aria-hidden="true" /> : <SpeakerHigh size={20} aria-hidden="true" />}
            </button>
            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-pressed={isFullscreen}
                aria-label={isFullscreen
                  ? (isEn ? 'Exit full screen' : 'Salir de pantalla completa')
                  : (isEn ? 'Enter full screen' : 'Pantalla completa')}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] bg-[#10281e] text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                {isFullscreen ? <ArrowsIn size={20} aria-hidden="true" /> : <ArrowsOut size={20} aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaused(true)}
              disabled={celebrating}
              aria-label={isEn ? 'Pause game' : 'Pausar juego'}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] bg-[#10281e] text-emerald-100 transition hover:border-emerald-400 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <Pause size={20} weight="fill" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 pb-28 sm:px-5 sm:py-6 sm:pb-28">
        {loadWarning && (
          <p role="status" className="mb-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-100">
            {loadWarningText(loadWarning, isEn)}
          </p>
        )}

        {saveStatus === 'error' && saveError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
            <p className="font-semibold">{localSaveErrorText(saveError, isEn)}</p>
            <button
              type="button"
              onClick={() => retryLocalSave()}
              className="inline-flex min-h-12 items-center rounded-full border border-rose-300/60 px-4 text-xs font-bold text-white transition hover:bg-rose-400/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200"
            >
              {isEn ? 'Retry local save' : 'Reintentar guardado local'}
            </button>
          </div>
        )}

        {!hydrated ? (
          <section className="rounded-3xl border border-[#1f3a2e] bg-[#0c2018] p-5 sm:p-7" aria-busy="true">
            <GameLoading />
          </section>
        ) : (
          <section className="game-surface rounded-3xl border border-[#1f3a2e] bg-[#0c2018] p-4 shadow-2xl sm:p-6">
            <div className="mb-4 grid gap-3 rounded-3xl border border-emerald-400/20 bg-[#091812] p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
              <div className="relative h-20 w-20 overflow-hidden rounded-3xl bg-white">
                <Image src={catalog.characterImage} alt={isEn ? catalog.imageAltEn : catalog.imageAltEs} fill sizes="80px" className="object-cover" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">{isEn ? `Mission with ${catalog.characterName}` : `Misión con ${catalog.characterName}`}</p>
                <h2 className="mt-1 font-display text-xl font-bold text-white">{isEn ? catalog.objectiveEn : catalog.objectiveEs}</h2>
                <p className="mt-1 text-sm text-emerald-100/80">{isEn ? catalog.skillEn : catalog.skillEs} · {isEn ? catalog.ageEn : catalog.ageEs} · {catalog.sessionMinutes}</p>
                <p className="mt-2 text-xs font-semibold text-amber-100">
                  {isEn
                    ? 'Scoring: finish for base points, +50 clean bonus, +35 per extra goal, gentle time bonus. Mistakes subtract a little, never your stars.'
                    : 'Puntuación: terminar da la base, +50 por nivel limpio, +35 por objetivo extra y bonus suave por tiempo. Los errores restan poco, nunca tus estrellas.'}
                </p>
              </div>
              <button type="button" onClick={handleRestartLevel} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#2a4a3b] px-4 text-sm font-bold text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400">
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
                {isEn ? 'Restart level' : 'Reiniciar nivel'}
              </button>
              <div className="sm:col-span-3">
                <div className="flex justify-between text-xs font-bold text-emerald-200/80"><span>{isEn ? `Level ${activeLevel} of ${catalog.levels}` : `Nivel ${activeLevel} de ${catalog.levels}`}</span><span>{gameStars}/{catalog.levels * 3} ★</span></div>
                <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((activeLevel / catalog.levels) * 100)} aria-label={isEn ? 'Game progress' : 'Progreso del juego'} className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.round((activeLevel / catalog.levels) * 100)}%` }} />
                </div>
              </div>
            </div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#1f3a2e] pb-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <span>{isEn ? 'Difficulty:' : 'Dificultad:'}</span>
                <StyledSelect
                  size="sm"
                  value={entry.difficulty}
                  onChange={(next) => setDifficulty(gameId, next)}
                  ariaLabel={isEn ? 'Difficulty' : 'Dificultad'}
                  options={DIFFICULTIES.map((difficulty) => ({
                    value: difficulty,
                    label: isEn ? DIFFICULTY_LABELS[difficulty].en : DIFFICULTY_LABELS[difficulty].es,
                  }))}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  {isEn
                    ? `Best score: ${entry.bestScore} · ${entry.unlockedLevel}/${catalog.levels} levels`
                    : `Récord: ${entry.bestScore} · ${entry.unlockedLevel}/${catalog.levels} niveles`}
                </span>
                {pendingForGame > 0 && (
                  <button
                    type="button"
                    disabled={savingScore}
                    onClick={() => void flushPendingScores(true)}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-amber-400 px-4 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                  >
                    <ArrowClockwise size={16} weight="bold" className={savingScore ? 'animate-spin' : ''} aria-hidden="true" />
                    {savingScore
                      ? (isEn ? 'Sending…' : 'Enviando…')
                      : (isEn ? `Retry leaderboard (${pendingForGame})` : `Reintentar tabla (${pendingForGame})`)}
                  </button>
                )}
              </div>
            </div>

            {syncInfo && (
              <p
                role={syncInfo.tone === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`mb-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-semibold ${
                  syncInfo.tone === 'success'
                    ? 'bg-emerald-400/10 text-emerald-200'
                    : syncInfo.tone === 'error'
                      ? 'bg-amber-400/10 text-amber-100'
                      : 'bg-white/5 text-slate-200'
                }`}
              >
                {syncInfo.tone === 'error' && <WarningCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />}
                <span>{syncInfo.text}</span>
              </p>
            )}

            <div
              className={paused || failureInfo ? 'pointer-events-none select-none opacity-25' : undefined}
              aria-hidden={paused || Boolean(failureInfo) || undefined}
              inert={paused || Boolean(failureInfo) || undefined}
            >
              <GameComponent
                key={`${gameId}-${entry.difficulty}-${activeLevel}-${attemptCount}`}
                locale={locale}
                initialLevel={activeLevel}
                unlockedLevel={entry.unlockedLevel}
                difficulty={entry.difficulty}
                seed={levelSeed}
                onLevelComplete={handleLevelComplete}
                onLevelFail={handleLevelFail}
                onHudUpdate={setHudState}
                paused={paused || Boolean(failureInfo)}
              />
            </div>
          </section>
        )}
      </div>

      {paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Game paused' : 'Juego en pausa'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07140f]/95 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#2a4a3b] bg-[#0c2018] p-6 text-center shadow-2xl">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              {isEn ? 'Paused' : 'En pausa'}
            </p>
            <h2 className="font-display text-2xl font-bold text-white">{gameTitle}</h2>
            <p className="mt-2 text-sm text-slate-300">
              {isEn ? 'Take a breath. Your progress is right where you left it.' : 'Respira. Tu progreso sigue justo donde lo dejaste.'}
            </p>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                autoFocus
                onClick={() => setPaused(false)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              >
                <Play size={18} weight="fill" aria-hidden="true" />
                {isEn ? 'Continue playing' : 'Seguir jugando'}
              </button>
              <Link
                href={`/${locale}/juegos`}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#2a4a3b] px-5 text-sm font-bold text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <ArrowLeft size={18} weight="bold" aria-hidden="true" />
                {isEn ? 'Back to games' : 'Volver a juegos'}
              </Link>
            </div>
          </div>
        </div>
      )}

      {failureInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Nice try' : 'Buen intento'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07140f]/95 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#2a4a3b] bg-[#0c2018] p-6 text-center shadow-2xl">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              {failureInfo.reason === 'timeout'
                ? (isEn ? 'Time is up' : 'Se acabó el tiempo')
                : (isEn ? 'Out of hearts' : 'Sin corazones')}
            </p>
            <h2 className="font-display text-2xl font-bold text-white">
              {isEn ? 'Nice try! Let’s play again' : '¡Buen intento! Vamos a probar otra vez'}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {isEn
                ? `Your stars and progress on level ${failureInfo.level} are safe.`
                : `Tus estrellas y tu progreso en el nivel ${failureInfo.level} siguen guardados.`}
            </p>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                autoFocus
                onClick={handleRetryLevel}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
                {isEn ? 'Retry level' : 'Reintentar nivel'}
              </button>
              <Link
                href={`/${locale}/juegos`}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#2a4a3b] px-5 text-sm font-bold text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <ArrowLeft size={18} weight="bold" aria-hidden="true" />
                {isEn ? 'Back to games' : 'Volver a juegos'}
              </Link>
            </div>
          </div>
        </div>
      )}

      <LevelCompleteToast
        key={`${completionInfo?.level ?? 0}-${state.autoAdvance}`}
        open={Boolean(completionInfo) && !paused && !celebrating}
        isEn={isEn}
        level={completionInfo?.level ?? 1}
        nextLevel={completionInfo?.nextLevel ?? 1}
        maxLevels={catalog.levels}
        stars={completionInfo?.stars ?? 0}
        scoreEarned={completionInfo?.scoreEarned ?? 0}
        autoAdvance={state.autoAdvance}
        countdownSeconds={3}
        unlockedAchievementTitle={completionInfo?.achievementTitle ?? null}
        onAdvance={handleAdvanceLevel}
        onDismiss={() => setCompletionInfo(null)}
        onToggleAutoAdvance={setAutoAdvance}
      />

      <ConfettiCelebration
        open={celebrating}
        locale={locale}
        gameTitle={gameTitle}
        onClose={() => setCelebrating(false)}
      />
    </div>
  );
}
