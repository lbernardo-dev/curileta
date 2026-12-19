'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Award, Compass, Star, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Play as PlayIcon } from '@phosphor-icons/react';
import { ArcadeFlightGame } from './ArcadeFlightGame';
import { CatchGame } from './CatchGame';
import { ColorsNumbersGame } from './ColorsNumbersGame';
import { ConfettiCelebration } from './ConfettiCelebration';
import { setGameAudioMuted } from './gameAudio';
import {
  createInitialProgress,
  createPendingScore,
  loadGamesProgress,
  MAX_PENDING_SCORES,
  saveGamesProgress,
  type GameKey,
  type GamesProgressState,
  type LoadProgressWarning,
  type SaveProgressError,
  type SaveProgressResult,
} from './gameProgress';
import { GeographyGame } from './GeographyGame';
import { LabyrinthGame } from './LabyrinthGame';
import { MathVisualGame } from './MathVisualGame';
import { MemoryGame } from './MemoryGame';
import { MusicSimonGame } from './MusicSimonGame';
import { PatternGame } from './PatternGame';
import { ShadowsGame } from './ShadowsGame';
import { TracingGame } from './TracingGame';
import { WordSentenceGame } from './WordSentenceGame';

interface ScoreRow {
  id: string;
  game_key: GameKey;
  nickname: string;
  score: number;
  level: number;
  difficulty?: string;
  stars?: number;
  created_at: string;
}

interface ScoreApiResponse {
  saved?: boolean;
  scores?: ScoreRow[];
  error?: string;
}

interface ScoreFeedback {
  tone: 'success' | 'error' | 'info';
  text: string;
}

const GAME_CARDS: Array<{
  key: GameKey;
  titleEs: string;
  titleEn: string;
  image: string;
  levels: number;
}> = [
  { key: 'labyrinth', titleEs: 'Laberintos del Bosque', titleEn: 'Forest Mazes', image: '/images/games/labyrinth.jpg', levels: 18 },
  { key: 'tracing', titleEs: 'Trazos Mágicos', titleEn: 'Magic Tracing', image: '/images/games/tracing.jpg', levels: 30 },
  { key: 'words', titleEs: 'Palabras y Oraciones', titleEn: 'Words & Sentences', image: '/images/games/words.jpg', levels: 24 },
  { key: 'colors-numbers', titleEs: 'Colores y Números', titleEn: 'Colors & Numbers', image: '/images/games/colors-numbers.jpg', levels: 24 },
  { key: 'geography', titleEs: 'Atlas Secreto', titleEn: 'Secret Atlas', image: '/images/games/geography.jpg', levels: 24 },
  { key: 'arcade', titleEs: 'Vuelo de Curileta', titleEn: 'Curileta’s Flight', image: '/images/games/arcade.jpg', levels: 18 },
  { key: 'memory', titleEs: 'Parejas del Bosque', titleEn: 'Forest Memory', image: '/images/games/memory.jpg', levels: 18 },
  { key: 'music', titleEs: 'Orquesta de Curileta', titleEn: 'Curileta’s Orchestra', image: '/images/games/music.jpg', levels: 18 },
  { key: 'pattern', titleEs: 'Serie Mágica', titleEn: 'Magic Sequence', image: '/images/games/pattern.jpg', levels: 18 },
  { key: 'shadows', titleEs: '¿Quién se esconde?', titleEn: 'Who’s Hiding?', image: '/images/games/shadows.jpg', levels: 18 },
  { key: 'catch', titleEs: 'Lluvia de Frutas y Sellos', titleEn: 'Harvest Catch', image: '/images/games/catch.jpg', levels: 18 },
  { key: 'math-visual', titleEs: 'Balanza del Bosque', titleEn: 'Forest Scale', image: '/images/games/math-visual.jpg', levels: 18 },
];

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

export function GamesHub({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const [activeGame, setActiveGame] = useState<GameKey>('labyrinth');
  const [progress, setProgress] = useState<GamesProgressState>(() => createInitialProgress());
  const [progressHydrated, setProgressHydrated] = useState(false);
  const [loadWarning, setLoadWarning] = useState<LoadProgressWarning | null>(null);
  const [localSaveStatus, setLocalSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [localSaveError, setLocalSaveError] = useState<SaveProgressError | null>(null);
  const [scores, setScores] = useState<ScoreRow[]>([]);
  const [savingScore, setSavingScore] = useState(false);
  const [scoreFeedback, setScoreFeedback] = useState<ScoreFeedback | null>(null);
  const [celebratingGameTitle, setCelebratingGameTitle] = useState<string | null>(null);

  const progressRef = useRef(progress);
  const mountedRef = useRef(true);
  const syncingRef = useRef(false);
  const activeGameRef = useRef<GameKey>(activeGame);
  const isEnRef = useRef(isEn);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    activeGameRef.current = activeGame;
    isEnRef.current = isEn;
  }, [activeGame, isEn]);

  const persistProgress = useCallback((next: GamesProgressState): SaveProgressResult => {
    const result = saveGamesProgress(next);
    if (result.ok) {
      setLocalSaveStatus('saved');
      setLocalSaveError(null);
    } else {
      setLocalSaveStatus('error');
      setLocalSaveError(result.error);
    }
    return result;
  }, []);

  const applyProgress = useCallback(
    (updater: (current: GamesProgressState) => GamesProgressState): SaveProgressResult => {
      const next = updater(progressRef.current);
      progressRef.current = next;
      setProgress(next);
      return persistProgress(next);
    },
    [persistProgress],
  );

  const flushPendingScores = useCallback(
    async (showStatus = false) => {
      if (syncingRef.current) return;
      if (progressRef.current.pendingScores.length === 0) {
        if (showStatus) {
          setScoreFeedback({
            tone: 'info',
            text: isEnRef.current
              ? 'Your latest score is already saved in the leaderboard.'
              : 'Tu última puntuación ya está guardada en la tabla.',
          });
        }
        return;
      }

      syncingRef.current = true;
      setSavingScore(true);

      try {
        while (mountedRef.current) {
          const pending = progressRef.current.pendingScores[0];
          if (!pending) break;

          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            if (showStatus || pending.gameKey === activeGameRef.current) {
              setScoreFeedback({
                tone: 'error',
                text: isEnRef.current
                  ? 'No connection. Your score stays pending and will retry when you are back online.'
                  : 'Sin conexión. Tu puntuación queda pendiente y se reintentará cuando vuelvas a estar en línea.',
              });
            }
            break;
          }

          const state = progressRef.current;
          let response: Response;
          try {
            response = await fetch('/api/games/scores', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                gameKey: pending.gameKey,
                nickname: state.nickname || (isEnRef.current ? 'Explorer' : 'Explorador'),
                score: pending.score,
                level: pending.level,
                difficulty: pending.difficulty,
                stars: pending.stars,
                playerId: state.playerId,
                clientScoreId: pending.id,
              }),
            });
          } catch {
            applyProgress((current) => ({
              ...current,
              pendingScores: current.pendingScores.map((item) =>
                item.id === pending.id
                  ? { ...item, attempts: item.attempts + 1, lastError: 'network-error' }
                  : item,
              ),
            }));
            if (mountedRef.current && pending.gameKey === activeGameRef.current) {
              setScoreFeedback({
                tone: 'error',
                text: isEnRef.current
                  ? 'Could not reach the leaderboard. Your score is still saved on this device and is queued to retry.'
                  : 'No se pudo conectar con la tabla. Tu puntuación sigue guardada en este dispositivo y queda en cola para reintentar.',
              });
            }
            break;
          }

          let data: ScoreApiResponse | null = null;
          try {
            data = (await response.json()) as ScoreApiResponse;
          } catch {
            data = null;
          }

          if (!mountedRef.current) break;

          if (response.ok && data?.saved === true) {
            applyProgress((current) => ({
              ...current,
              pendingScores: current.pendingScores.filter((item) => item.id !== pending.id),
            }));
            if (pending.gameKey === activeGameRef.current) {
              if (Array.isArray(data.scores)) setScores(data.scores);
              setScoreFeedback({
                tone: 'success',
                text: isEnRef.current
                  ? 'Score saved to the leaderboard!'
                  : '¡Puntuación guardada en la tabla!',
              });
            }
            continue;
          }

          const failureCode =
            response.status === 429 ? 'rate-limited' : response.status === 400 ? 'rejected' : 'server-error';
          applyProgress((current) => ({
            ...current,
            pendingScores: current.pendingScores.map((item) =>
              item.id === pending.id
                ? { ...item, attempts: item.attempts + 1, lastError: failureCode }
                : item,
            ),
          }));
          if (pending.gameKey === activeGameRef.current) {
            setScoreFeedback({
              tone: 'error',
              text:
                response.status === 429
                  ? isEnRef.current
                    ? 'Saved too recently. Wait a few seconds and retry; your score is still queued.'
                    : 'Se guardó hace muy poco. Espera unos segundos y reintenta; tu puntuación sigue en cola.'
                  : isEnRef.current
                    ? 'The leaderboard did not confirm the save. Your score is still on this device and queued to retry.'
                    : 'La tabla no confirmó el guardado. Tu puntuación sigue en este dispositivo y en cola para reintentar.',
            });
          }
          break;
        }
      } finally {
        syncingRef.current = false;
        if (mountedRef.current) setSavingScore(false);
      }
    },
    [applyProgress],
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (!mountedRef.current) return;
      const result = loadGamesProgress();
      progressRef.current = result.state;
      setProgress(result.state);
      setGameAudioMuted(result.state.audioMuted);
      setLoadWarning(result.warning ?? null);
      setProgressHydrated(true);
      if (result.state.pendingScores.length > 0) {
        window.setTimeout(() => {
          if (mountedRef.current) void flushPendingScores(false);
        }, 0);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [flushPendingScores]);

  useEffect(() => {
    const handleOnline = () => {
      if (progressRef.current.pendingScores.length > 0) void flushPendingScores(false);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushPendingScores]);

  const totalStars = useMemo(() => {
    return Object.values(progress.games).reduce(
      (sum, entry) => sum + Object.values(entry.starsByLevel).reduce((a, b) => a + b, 0),
      0,
    );
  }, [progress]);

  const activeEntry = progress.games[activeGame];
  const activePendingCount = progress.pendingScores.filter((item) => item.gameKey === activeGame).length;

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({
      gameKey: activeGame,
      difficulty: activeEntry.difficulty,
    });
    fetch(`/api/games/scores?${query.toString()}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { scores?: ScoreRow[] } | null) => {
        if (!cancelled && data && Array.isArray(data.scores)) {
          setScores(data.scores);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeGame, activeEntry.difficulty]);

  const handleToggleMute = () => {
    applyProgress((current) => ({ ...current, audioMuted: !current.audioMuted }));
    setGameAudioMuted(progressRef.current.audioMuted);
  };

  const handleNicknameChange = (nickname: string) => {
    applyProgress((current) => ({ ...current, nickname: nickname.slice(0, 24) }));
  };

  const handleRetryLocalSave = () => {
    persistProgress(progressRef.current);
  };

  const handleLevelComplete = useCallback(
    (gameKey: GameKey, level: number, stars: number, scoreEarned: number) => {
      const card = GAME_CARDS.find((g) => g.key === gameKey);
      const maxLevels = card?.levels || 18;

      if (level >= maxLevels && card) {
        setCelebratingGameTitle(isEn ? card.titleEn : card.titleEs);
      }

      const difficulty = progressRef.current.games[gameKey].difficulty;
      const pending = createPendingScore({
        gameKey,
        level,
        stars,
        score: scoreEarned,
        difficulty,
      });

      const saveResult = applyProgress((current) => {
        const entry = current.games[gameKey];
        const prevStars = entry.starsByLevel[level] || 0;
        const nextUnlocked = Math.min(maxLevels, Math.max(entry.unlockedLevel, level + 1));
        const nextBest = Math.max(entry.bestScore, scoreEarned);
        return {
          ...current,
          games: {
            ...current.games,
            [gameKey]: {
              ...entry,
              unlockedLevel: nextUnlocked,
              bestScore: nextBest,
              starsByLevel: {
                ...entry.starsByLevel,
                [level]: Math.max(prevStars, stars),
              },
            },
          },
          pendingScores: [...current.pendingScores, pending].slice(-MAX_PENDING_SCORES),
        };
      });

      if (!saveResult.ok) {
        setScoreFeedback({
          tone: 'error',
          text: isEn
            ? 'The level is complete, but local progress could not be saved. Retry saving below.'
            : '¡Nivel completado! Pero no se pudo guardar el progreso local. Reintenta el guardado abajo.',
        });
      }
      void flushPendingScores(false);
    },
    [applyProgress, flushPendingScores, isEn],
  );

  const handleSaveScore = () => {
    const current = progressRef.current;
    const entry = current.games[activeGame];
    const hasPendingForGame = current.pendingScores.some((item) => item.gameKey === activeGame);

    if (!hasPendingForGame && entry.bestScore > 0) {
      const completedLevels = Object.keys(entry.starsByLevel)
        .map((key) => Number(key))
        .filter((lvl) => Number.isInteger(lvl) && lvl >= 1);
      const bestLevel = completedLevels.length
        ? Math.max(...completedLevels)
        : Math.max(1, Math.min(entry.unlockedLevel, GAME_CARDS.find((g) => g.key === activeGame)?.levels || 18));
      const pending = createPendingScore({
        gameKey: activeGame,
        score: entry.bestScore,
        level: bestLevel,
        stars: entry.starsByLevel[bestLevel] || 0,
        difficulty: entry.difficulty,
      });
      applyProgress((state) => ({
        ...state,
        pendingScores: [...state.pendingScores, pending].slice(-MAX_PENDING_SCORES),
      }));
    }

    void flushPendingScores(true);
  };

  return (
    <div className="space-y-8">
      <ConfettiCelebration
        open={Boolean(celebratingGameTitle)}
        locale={locale}
        gameTitle={celebratingGameTitle || ''}
        onClose={() => setCelebratingGameTitle(null)}
      />

      {loadWarning && (
        <p role="status" className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-100">
          {loadWarningText(loadWarning, isEn)}
        </p>
      )}

      {/* Passport & Nickname bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-4 text-white shadow-lg sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 rounded-full bg-amber-400/15 px-3.5 py-1.5 text-sm font-bold text-amber-300 ring-1 ring-amber-400/30">
            <Star className="h-4 w-4 fill-current" />
            <span>{totalStars} {isEn ? 'Stars' : 'Estrellas'}</span>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Compass className="h-4 w-4 text-emerald-400" />
            <span>{isEn ? 'Explorer name (optional):' : 'Apodo (sin registro):'}</span>
            <input
              type="text"
              maxLength={24}
              value={progress.nickname}
              onChange={(e) => handleNicknameChange(e.target.value)}
              placeholder={isEn ? 'Explorer' : 'Explorador'}
              className="h-9 w-36 rounded-lg border border-[#414141] bg-[#181818] px-2.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
            />
          </label>

          {localSaveStatus === 'saved' && localSaveError === null && (
            <span role="status" className="text-[11px] font-semibold text-emerald-300">
              {isEn ? 'Saved on this device' : 'Guardado en este dispositivo'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#414141] bg-[#181818] px-3.5 text-xs font-semibold text-slate-200 hover:border-emerald-400"
        >
          {progress.audioMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          <span>{progress.audioMuted ? (isEn ? 'Sound off' : 'Sin sonido') : (isEn ? 'Sound on' : 'Con sonido')}</span>
        </button>
      </section>

      {localSaveStatus === 'error' && localSaveError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
          <p className="font-semibold">{localSaveErrorText(localSaveError, isEn)}</p>
          <button
            type="button"
            onClick={handleRetryLocalSave}
            className="inline-flex min-h-11 items-center rounded-full border border-rose-300/60 px-4 text-xs font-bold text-white hover:bg-rose-400/20"
          >
            {isEn ? 'Retry local save' : 'Reintentar guardado local'}
          </button>
        </div>
      )}

      {/* Visual Photo Game Selector */}
      <nav aria-label={isEn ? 'Choose a game' : 'Elige un juego'} className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {GAME_CARDS.map((card) => {
          const entry = progress.games[card.key];
          const isSelected = activeGame === card.key;
          const starsEarned = Object.values(entry.starsByLevel).reduce((a, b) => a + b, 0);
          return (
            <article
              key={card.key}
              className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                isSelected
                  ? 'border-emerald-400 bg-[#133225] text-white shadow-xl ring-2 ring-emerald-400/40 scale-[1.01]'
                  : 'border-[#313131] bg-[#1F1F1F] text-slate-100 hover:border-emerald-500/50 hover:bg-[#252525]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveGame(card.key);
                  setScoreFeedback(null);
                }}
                aria-pressed={isSelected}
                className="block w-full rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#12261d]">
                  <Image
                    src={card.image}
                    alt={isEn ? card.titleEn : card.titleEs}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
                    <Star className="h-3 w-3 fill-current" />
                    <span>{starsEarned}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                  <p className="truncate font-display text-sm font-bold sm:text-base">
                    {isEn ? card.titleEn : card.titleEs}
                  </p>
                  <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    {isEn ? `Lvl ${entry.unlockedLevel}` : `Niv ${entry.unlockedLevel}`}
                  </span>
                </div>
              </button>
              <Link
                href={`/${locale}/juegos/${card.key}`}
                aria-label={isEn
                  ? `Play ${card.titleEn} in immersive mode`
                  : `Jugar a ${card.titleEs} en modo inmersivo`}
                title={isEn ? 'Play immersive' : 'Jugar en modo inmersivo'}
                className="absolute right-2 top-2 inline-flex min-h-12 min-w-12 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-lg transition hover:bg-emerald-300 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              >
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
              </Link>
            </article>
          );
        })}
      </nav>

      {/* Active Game + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section key={`${activeGame}-${progressHydrated ? 'hydrated' : 'init'}`} className="game-surface rounded-3xl border border-[#313131] bg-[#12261d] p-5 shadow-2xl sm:p-7">
          <div className="mb-4 flex justify-end border-b border-white/10 pb-4">
            <Link
              href={`/${locale}/juegos/${activeGame}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            >
              <PlayIcon size={18} weight="fill" aria-hidden="true" />
              <span>{isEn ? 'Play immersive' : 'Jugar en modo inmersivo'}</span>
            </Link>
          </div>
          {activeGame === 'labyrinth' && (
            <LabyrinthGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('labyrinth', lvl, stars, score)}
            />
          )}
          {activeGame === 'tracing' && (
            <TracingGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('tracing', lvl, stars, score)}
            />
          )}
          {activeGame === 'words' && (
            <WordSentenceGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('words', lvl, stars, score)}
            />
          )}
          {activeGame === 'colors-numbers' && (
            <ColorsNumbersGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('colors-numbers', lvl, stars, score)}
            />
          )}
          {activeGame === 'geography' && (
            <GeographyGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('geography', lvl, stars, score)}
            />
          )}
          {activeGame === 'arcade' && (
            <ArcadeFlightGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('arcade', lvl, stars, score)}
            />
          )}
          {activeGame === 'memory' && (
            <MemoryGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('memory', lvl, stars, score)}
            />
          )}
          {activeGame === 'music' && (
            <MusicSimonGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('music', lvl, stars, score)}
            />
          )}
          {activeGame === 'pattern' && (
            <PatternGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('pattern', lvl, stars, score)}
            />
          )}
          {activeGame === 'shadows' && (
            <ShadowsGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('shadows', lvl, stars, score)}
            />
          )}
          {activeGame === 'catch' && (
            <CatchGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('catch', lvl, stars, score)}
            />
          )}
          {activeGame === 'math-visual' && (
            <MathVisualGame
              locale={locale}
              initialLevel={activeEntry.unlockedLevel}
              unlockedLevel={activeEntry.unlockedLevel}
              onLevelComplete={(lvl, stars, score) => handleLevelComplete('math-visual', lvl, stars, score)}
            />
          )}
        </section>

        <aside className="h-fit space-y-4 rounded-3xl border border-[#313131] bg-[#1F1F1F] p-5 text-white shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-[#313131] pb-3">
            <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold">
              <Trophy className="h-5 w-5 text-amber-400" />
              <span>{isEn ? 'Top Explorers' : 'Tabla de puntos'}</span>
            </h3>
            <span className="rounded-full bg-[#181818] px-2.5 py-1 text-xs font-bold text-amber-300">
              {isEn ? 'Best' : 'Récord'}: {activeEntry.bestScore}
            </span>
          </div>

          <button
            type="button"
            disabled={(activePendingCount === 0 && activeEntry.bestScore <= 0) || savingScore}
            onClick={handleSaveScore}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Award className="h-4 w-4" />
            <span>
              {savingScore
                ? (isEn ? 'Saving…' : 'Guardando…')
                : activePendingCount > 0
                  ? (isEn ? `Retry save (${activePendingCount})` : `Reintentar guardado (${activePendingCount})`)
                  : (isEn ? 'Save my score' : 'Guardar mi puntuación')}
            </span>
          </button>

          {scoreFeedback && (
            <p
              role="status"
              aria-live="polite"
              className={`text-center text-xs font-semibold ${
                scoreFeedback.tone === 'success'
                  ? 'text-emerald-300'
                  : scoreFeedback.tone === 'error'
                    ? 'text-amber-200'
                    : 'text-slate-300'
              }`}
            >
              {scoreFeedback.text}
            </p>
          )}

          {scores.length > 0 ? (
            <ol className="space-y-2 text-xs">
              {scores.map((row, idx) => (
                <li key={row.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#181818] px-3 py-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-200">
                    <span className="text-amber-300">#{idx + 1}</span>
                    <span className="truncate max-w-[120px]">{row.nickname}</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-300">{row.score} pts</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-[#181818] p-4 text-center text-xs text-slate-400">
              {isEn ? 'Play a level and save your score to appear here!' : '¡Supera un nivel y guarda tu puntuación para estrenar la tabla!'}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
