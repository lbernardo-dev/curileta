'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import {
  ArrowClockwise,
  CalendarBlank,
  CaretDown,
  Compass,
  Heart,
  Play,
  ShieldCheck,
  Sparkle,
  SpeakerHigh,
  SpeakerSlash,
  Star,
  Trophy,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import {
  ACHIEVEMENTS,
  countCompletedLevels,
  countPlayedGames,
  countTotalStars,
  getUnlockedAchievementIds,
} from './core/achievements';
import { getDailyChallenge } from './core/daily';
import {
  DIFFICULTY_LABELS,
  GAME_CATALOG,
  GAME_CATALOG_BY_KEY,
  type GameCategory,
} from './gameCatalog';
import type { GameKey, LoadProgressWarning, SaveProgressError } from './gameProgress';
import { AdventureMapSection } from './AdventureMapSection';
import { CuriletaAlbumSection } from './CuriletaAlbumSection';
import { PartnerBanner } from './PartnerBanner';
import { useGamesProgress, type ScoreSyncOutcome } from './useGamesProgress';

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

type FilterKey = 'all' | 'favorites' | GameCategory;

const CATEGORY_LABELS: Record<FilterKey, { es: string; en: string }> = {
  all: { es: 'Todos', en: 'All' },
  favorites: { es: 'Favoritos', en: 'Favorites' },
  logic: { es: 'Lógica', en: 'Logic' },
  language: { es: 'Palabras', en: 'Words' },
  numbers: { es: 'Números', en: 'Numbers' },
  world: { es: 'Geografía', en: 'Geography' },
  music: { es: 'Música', en: 'Music' },
  action: { es: 'Arcade', en: 'Arcade' },
};

const SKILL_GROUPS: Array<{
  id: string;
  labelEs: string;
  labelEn: string;
  categories: GameCategory[];
}> = [
  { id: 'logic', labelEs: 'Lógica y memoria', labelEn: 'Logic and memory', categories: ['logic'] },
  { id: 'language', labelEs: 'Lectura y trazos', labelEn: 'Reading and tracing', categories: ['language'] },
  { id: 'numbers', labelEs: 'Números y conteo', labelEn: 'Numbers and counting', categories: ['numbers'] },
  { id: 'world', labelEs: 'Mundo y cultura', labelEn: 'World and culture', categories: ['world'] },
  { id: 'music', labelEs: 'Música y ritmo', labelEn: 'Music and rhythm', categories: ['music'] },
  { id: 'action', labelEs: 'Coordinación', labelEn: 'Coordination', categories: ['action'] },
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
          ? 'No connection. Pending scores stay on this device and will retry online.'
          : 'Sin conexión. Las puntuaciones pendientes siguen en este dispositivo y se reintentarán en línea.',
      };
    case 'network-error':
      return {
        tone: 'error',
        text: isEn
          ? 'Could not reach the leaderboard. Pending scores remain queued.'
          : 'No se pudo conectar con la tabla. Las puntuaciones pendientes siguen en cola.',
      };
    case 'rate-limited':
      return {
        tone: 'error',
        text: isEn
          ? 'Saved too recently. Wait a few seconds and retry.'
          : 'Se guardó hace muy poco. Espera unos segundos y reintenta.',
      };
    case 'rejected':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard rejected a score. It remains queued on this device.'
          : 'La tabla rechazó una puntuación. Sigue en cola en este dispositivo.',
      };
    case 'server-error':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard did not confirm the save. Retry in a moment.'
          : 'La tabla no confirmó el guardado. Reintenta en un momento.',
      };
    case 'nothing-pending':
      return {
        tone: 'info',
        text: isEn ? 'No pending scores to send.' : 'No hay puntuaciones pendientes por enviar.',
      };
  }
}

export function GamesHub({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const {
    state,
    hydrated,
    loadWarning,
    saveStatus,
    saveError,
    savingScore,
    lastSync,
    setNickname,
    toggleMute,
    toggleFavorite,
    setAutoAdvance,
    retryLocalSave,
    flushPendingScores,
  } = useGamesProgress();

  const [filter, setFilter] = useState<FilterKey>('all');
  const [leaderboardGame, setLeaderboardGame] = useState<GameKey>('labyrinth');
  const [scores, setScores] = useState<ScoreRow[]>([]);
  const [loadingScores, setLoadingScores] = useState(false);
  const [scoresError, setScoresError] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showParents, setShowParents] = useState(false);

  const dailyChallenge = useMemo(() => getDailyChallenge(), []);
  const totalStars = useMemo(() => countTotalStars(state), [state]);
  const completedLevels = useMemo(() => countCompletedLevels(state), [state]);
  const playedGames = useMemo(() => countPlayedGames(state), [state]);
  const unlockedAchievementIds = useMemo(() => new Set(getUnlockedAchievementIds(state)), [state]);
  const totalMaxLevels = useMemo(
    () => GAME_CATALOG.reduce((sum, entry) => sum + entry.levels, 0),
    [],
  );

  const filteredGames = useMemo(() => {
    if (filter === 'all') return GAME_CATALOG;
    if (filter === 'favorites') {
      return GAME_CATALOG.filter((entry) => state.favorites.includes(entry.key));
    }
    return GAME_CATALOG.filter((entry) => entry.category === filter);
  }, [filter, state.favorites]);

  const continueGames = useMemo(
    () => state.lastPlayed.map((key) => GAME_CATALOG_BY_KEY[key]).filter(Boolean).slice(0, 4),
    [state.lastPlayed],
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/games/scores?gameKey=${encodeURIComponent(leaderboardGame)}`)
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          setScoresError(true);
          setScores([]);
          return;
        }
        const data = (await response.json()) as { scores?: ScoreRow[] };
        if (!active) return;
        setScoresError(false);
        setScores(Array.isArray(data.scores) ? data.scores : []);
      })
      .catch(() => {
        if (!active) return;
        setScoresError(true);
        setScores([]);
      })
      .finally(() => {
        if (active) setLoadingScores(false);
      });
    return () => {
      active = false;
    };
  }, [leaderboardGame]);

  const syncInfo = lastSync ? syncMessage(lastSync.outcome, isEn) : null;
  const pendingCount = state.pendingScores.length;

  return (
    <div className="space-y-8">
      {loadWarning && (
        <p role="status" className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-100">
          {loadWarningText(loadWarning, isEn)}
        </p>
      )}

      {saveStatus === 'error' && saveError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
          <p className="font-semibold">{localSaveErrorText(saveError, isEn)}</p>
          <button
            type="button"
            onClick={() => retryLocalSave()}
            className="inline-flex min-h-12 items-center rounded-full border border-rose-300/60 px-4 text-xs font-bold text-white transition hover:bg-rose-400/20"
          >
            {isEn ? 'Retry local save' : 'Reintentar guardado local'}
          </button>
        </div>
      )}

      {/* Player Profile Header */}
      <section
        aria-label={isEn ? 'Player profile' : 'Perfil del explorador'}
        className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-4 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5 sm:max-w-xs">
              <span className="text-xs font-bold text-emerald-200/80">
                {isEn ? 'Your explorer nickname' : 'Tu apodo de explorador'}
              </span>
              <input
                type="text"
                maxLength={24}
                value={state.nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder={isEn ? 'Explorer' : 'Explorador'}
                aria-label={isEn ? 'Explorer nickname' : 'Apodo de explorador'}
                className="h-12 w-full rounded-2xl border border-[#2a4a3b] bg-[#091812] px-4 text-sm font-semibold text-white placeholder:text-emerald-200/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-12 items-center gap-1.5 rounded-2xl bg-amber-400/15 px-3.5 text-sm font-bold text-amber-300">
                <Star size={18} weight="fill" aria-hidden="true" />
                <span>{hydrated ? totalStars : 0}</span>
              </span>
              <span className="inline-flex h-12 items-center gap-1.5 rounded-2xl bg-emerald-400/15 px-3.5 text-sm font-bold text-emerald-200">
                <Compass size={18} weight="fill" aria-hidden="true" />
                <span>{hydrated ? `${completedLevels}/${totalMaxLevels}` : `0/${totalMaxLevels}`}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAchievements(true)}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[#2a4a3b] bg-[#133025] px-4 text-sm font-bold text-amber-200 transition hover:border-amber-300/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              <Trophy size={18} weight="fill" aria-hidden="true" />
              <span>
                {isEn
                  ? `Achievements (${unlockedAchievementIds.size}/${ACHIEVEMENTS.length})`
                  : `Logros (${unlockedAchievementIds.size}/${ACHIEVEMENTS.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowParents(true)}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#2a4a3b] bg-[#133025] px-4 text-sm font-bold text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <ShieldCheck size={18} weight="fill" aria-hidden="true" />
              <span>{isEn ? 'Parents' : 'Familias'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={state.audioMuted}
              aria-label={state.audioMuted
                ? (isEn ? 'Turn game sound on' : 'Activar sonido')
                : (isEn ? 'Turn game sound off' : 'Silenciar sonido')}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] bg-[#133025] text-emerald-100 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              {state.audioMuted ? <SpeakerSlash size={20} aria-hidden="true" /> : <SpeakerHigh size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </section>

      {/* Daily Challenge & Continue Playing */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section
          aria-label={isEn ? 'Daily challenge' : 'Desafío del día'}
          className="rounded-3xl border border-amber-400/30 bg-[#1a2215] p-5 lg:col-span-1"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <CalendarBlank size={16} weight="fill" aria-hidden="true" />
            <span>{isEn ? 'Optional daily challenge' : 'Desafío opcional del día'}</span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-white">
            {isEn ? dailyChallenge.titleEn : dailyChallenge.titleEs}
          </h2>
          <p className="mt-1 text-sm text-emerald-100/80">
            {isEn ? dailyChallenge.goalEn : dailyChallenge.goalEs}
          </p>
          <Link
            href={`/${locale}/juegos/${dailyChallenge.gameKey}`}
            className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            <Play size={16} weight="fill" aria-hidden="true" />
            <span>{isEn ? 'Play today' : 'Jugar hoy'}</span>
          </Link>
        </section>

        <section
          aria-label={isEn ? 'Continue playing' : 'Continuar jugando'}
          className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-5 lg:col-span-2"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Sparkle size={16} weight="fill" aria-hidden="true" />
            <span>{isEn ? 'Continue playing' : 'Continuar jugando'}</span>
          </div>

          {continueGames.length === 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-emerald-100/75">
                {isEn
                  ? 'Pick any game below to start your adventure. Your progress saves automatically on this device.'
                  : 'Elige cualquier juego de abajo para empezar tu aventura. Tu progreso se guarda automáticamente en este dispositivo.'}
              </p>
              <Link
                href={`/${locale}/juegos/labyrinth`}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                <Play size={16} weight="fill" aria-hidden="true" />
                <span>{isEn ? 'Start playing' : 'Empezar a jugar'}</span>
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {continueGames.map((entry) => {
                const progress = state.games[entry.key];
                return (
                  <Link
                    key={entry.key}
                    href={`/${locale}/juegos/${entry.key}`}
                    className="flex items-center gap-3 rounded-2xl border border-[#244236] bg-[#091812] p-2.5 transition hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-emerald-950">
                      <Image
                        src={entry.image}
                        alt={isEn ? entry.titleEn : entry.titleEs}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">
                        {isEn ? entry.titleEn : entry.titleEs}
                      </p>
                      <p className="text-xs text-emerald-200/75">
                        {isEn
                          ? `Level ${progress.unlockedLevel}/${entry.levels}`
                          : `Nivel ${progress.unlockedLevel}/${entry.levels}`}
                      </p>
                    </div>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                      <Play size={16} weight="fill" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Category & Favorites Filter */}
      <section aria-label={isEn ? 'Games catalog' : 'Catálogo de juegos'} className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(CATEGORY_LABELS) as FilterKey[]).map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(key)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  active
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-[#244236] bg-[#0f241c] text-emerald-100 hover:border-emerald-400'
                }`}
              >
                {key === 'favorites' && <Heart size={15} weight={active ? 'fill' : 'regular'} aria-hidden="true" />}
                <span>{isEn ? CATEGORY_LABELS[key].en : CATEGORY_LABELS[key].es}</span>
              </button>
            );
          })}
        </div>

        {filteredGames.length === 0 ? (
          <div className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-8 text-center">
            <p className="text-sm font-semibold text-emerald-100/80">
              {isEn
                ? 'You have not added any favorite games yet. Tap the heart on any card to keep it handy.'
                : 'Todavía no has marcado juegos favoritos. Pulsa el corazón en cualquier tarjeta para tenerlo a mano.'}
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 inline-flex min-h-12 items-center rounded-full bg-emerald-400 px-5 text-sm font-bold text-slate-950"
            >
              {isEn ? 'Show all games' : 'Ver todos los juegos'}
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGames.map((entry) => {
              const progress = state.games[entry.key];
              const starsEarned = Object.values(progress.starsByLevel).reduce((sum, v) => sum + v, 0);
              const isFavorite = state.favorites.includes(entry.key);
              const percent = Math.round((Math.min(progress.unlockedLevel, entry.levels) / entry.levels) * 100);

              return (
                <article
                  key={entry.key}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#1f3a2e] bg-[#0f241c] transition hover:border-emerald-400/70"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#091812]">
                    <Image
                      src={entry.image}
                      alt={isEn ? entry.titleEn : entry.titleEs}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => toggleFavorite(entry.key)}
                      aria-pressed={isFavorite}
                      aria-label={isFavorite
                        ? (isEn ? `Remove ${entry.titleEn} from favorites` : `Quitar ${entry.titleEs} de favoritos`)
                        : (isEn ? `Add ${entry.titleEn} to favorites` : `Añadir ${entry.titleEs} a favoritos`)}
                      className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#091812]/80 text-white backdrop-blur transition hover:bg-[#091812] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                    >
                      <Heart
                        size={20}
                        weight={isFavorite ? 'fill' : 'regular'}
                        className={isFavorite ? 'text-rose-400' : 'text-white'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-200">
                        {isEn ? CATEGORY_LABELS[entry.category].en : CATEGORY_LABELS[entry.category].es}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Star size={14} weight="fill" aria-hidden="true" />
                        {hydrated ? starsEarned : 0}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-white">
                      {isEn ? entry.titleEn : entry.titleEs}
                    </h3>
                    <p className="mt-1 flex-1 text-sm text-emerald-100/75">
                      {isEn ? entry.descriptionEn : entry.descriptionEs}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-emerald-200/80">
                        <span>
                          {isEn
                            ? `Level ${progress.unlockedLevel}/${entry.levels}`
                            : `Nivel ${progress.unlockedLevel}/${entry.levels}`}
                        </span>
                        <span>{isEn ? DIFFICULTY_LABELS[progress.difficulty].en : DIFFICULTY_LABELS[progress.difficulty].es}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#091812]">
                        <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${percent}%` }} />
                      </div>
                    </div>

                    <Link
                      href={`/${locale}/juegos/${entry.key}`}
                      className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
                    >
                      <Play size={16} weight="fill" aria-hidden="true" />
                      <span>{isEn ? 'Play now' : 'Jugar ahora'}</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <AdventureMapSection locale={locale} totalStars={totalStars} state={state} />

      <CuriletaAlbumSection locale={locale} totalStars={totalStars} />

      {/* Public Leaderboard */}
      <section
        aria-label={isEn ? 'Public leaderboard' : 'Tabla pública de puntuaciones'}
        className="rounded-3xl border border-[#1f3a2e] bg-[#0f241c] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isEn ? 'Public leaderboard' : 'Tabla pública de puntuaciones'}
            </h2>
            <p className="mt-0.5 text-xs text-emerald-200/70">
              {isEn
                ? 'Top scores saved with explorer nicknames. Your personal record stays safe on this device.'
                : 'Mejores puntuaciones guardadas con apodo. Tu récord personal siempre se conserva en este dispositivo.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative inline-flex items-center">
              <select
                value={leaderboardGame}
                onChange={(event) => setLeaderboardGame(event.target.value as GameKey)}
                aria-label={isEn ? 'Choose game leaderboard' : 'Elegir juego de la tabla'}
                className="h-12 appearance-none rounded-2xl border border-[#2a4a3b] bg-[#091812] pl-4 pr-10 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                {GAME_CATALOG.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {isEn ? entry.titleEn : entry.titleEs}
                  </option>
                ))}
              </select>
              <CaretDown size={16} weight="bold" className="pointer-events-none absolute right-3.5 text-emerald-300" aria-hidden="true" />
            </div>

            {pendingCount > 0 && (
              <button
                type="button"
                disabled={savingScore}
                onClick={() => void flushPendingScores(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-4 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <ArrowClockwise size={16} weight="bold" className={savingScore ? 'animate-spin' : ''} aria-hidden="true" />
                <span>
                  {isEn ? `Send pending (${pendingCount})` : `Enviar pendientes (${pendingCount})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {syncInfo && (
          <p
            role={syncInfo.tone === 'error' ? 'alert' : 'status'}
            className={`mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-semibold ${
              syncInfo.tone === 'success'
                ? 'bg-emerald-400/10 text-emerald-200'
                : syncInfo.tone === 'error'
                  ? 'bg-amber-400/10 text-amber-100'
                  : 'bg-white/5 text-slate-200'
            }`}
          >
            {syncInfo.tone === 'error' && <WarningCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />}
            <span>{syncInfo.text}</span>
          </p>
        )}

        <div className="mt-4">
          {loadingScores ? (
            <div className="space-y-2 py-2" aria-busy="true">
              <div className="h-10 animate-pulse rounded-xl bg-white/5" />
              <div className="h-10 animate-pulse rounded-xl bg-white/5" />
              <div className="h-10 animate-pulse rounded-xl bg-white/5" />
            </div>
          ) : scoresError ? (
            <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-emerald-100/80">
              {isEn
                ? 'Could not load the public leaderboard right now. Your progress is still saved on this device.'
                : 'No se pudo cargar la tabla pública ahora mismo. Tu progreso sigue guardado en este dispositivo.'}
            </p>
          ) : scores.length === 0 ? (
            <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-emerald-100/80">
              {isEn
                ? 'No public scores for this game yet. Be the first explorer to save one.'
                : 'Aún no hay puntuaciones públicas en este juego. Sé el primero en guardar una.'}
            </p>
          ) : (
            <ol className="divide-y divide-[#1f3a2e] overflow-hidden rounded-2xl border border-[#1f3a2e] bg-[#091812]">
              {scores.map((row, index) => (
                <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-xs font-bold text-emerald-200">
                      {index + 1}
                    </span>
                    <span className="truncate font-bold text-white">{row.nickname}</span>
                    <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-emerald-100/80 sm:inline">
                      {isEn ? `Lvl ${row.level}` : `Niv ${row.level}`}
                    </span>
                  </div>
                  <span className="shrink-0 font-bold text-amber-300">{row.score} pts</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* Subtle Partner Collaboration Logo (bottom, non-prominent) */}
      <PartnerBanner locale={locale} />

      {/* Achievements Modal */}
      {showAchievements && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Achievements' : 'Logros'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#2a4a3b] bg-[#0c2018] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold">{isEn ? 'Achievements' : 'Logros'}</h2>
                <p className="text-sm text-emerald-200/75">
                  {isEn
                    ? `${unlockedAchievementIds.size} of ${ACHIEVEMENTS.length} unlocked`
                    : `${unlockedAchievementIds.size} de ${ACHIEVEMENTS.length} desbloqueados`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAchievements(false)}
                aria-label={isEn ? 'Close achievements' : 'Cerrar logros'}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] text-emerald-100 hover:border-emerald-400"
              >
                <X size={20} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((item) => {
                const unlocked = unlockedAchievementIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 ${
                      unlocked
                        ? 'border-amber-400/50 bg-amber-400/10'
                        : 'border-[#1f3a2e] bg-[#091812] opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Trophy
                        size={18}
                        weight="fill"
                        className={unlocked ? 'text-amber-300' : 'text-emerald-200/40'}
                        aria-hidden="true"
                      />
                      <h3 className="text-sm font-bold text-white">
                        {isEn ? item.titleEn : item.titleEs}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-emerald-100/80">
                      {isEn ? item.descriptionEn : item.descriptionEs}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Parents Panel Modal */}
      {showParents && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Parents panel' : 'Panel para familias'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#2a4a3b] bg-[#0c2018] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold">
                  {isEn ? 'For parents and guardians' : 'Panel para familias'}
                </h2>
                <p className="text-sm text-emerald-200/75">
                  {isEn
                    ? 'Progress stored locally on this device. No personal data is collected.'
                    : 'Progreso guardado solo en este dispositivo. No se recopilan datos personales.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowParents(false)}
                aria-label={isEn ? 'Close parents panel' : 'Cerrar panel para familias'}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-[#2a4a3b] text-emerald-100 hover:border-emerald-400"
              >
                <X size={20} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-[#1f3a2e] bg-[#091812] p-3">
                <p className="text-2xl font-bold text-amber-300">{totalStars}</p>
                <p className="text-xs text-emerald-200/75">{isEn ? 'Stars' : 'Estrellas'}</p>
              </div>
              <div className="rounded-2xl border border-[#1f3a2e] bg-[#091812] p-3">
                <p className="text-2xl font-bold text-emerald-300">{completedLevels}</p>
                <p className="text-xs text-emerald-200/75">{isEn ? 'Levels' : 'Niveles'}</p>
              </div>
              <div className="rounded-2xl border border-[#1f3a2e] bg-[#091812] p-3">
                <p className="text-2xl font-bold text-white">{playedGames}/{GAME_CATALOG.length}</p>
                <p className="text-xs text-emerald-200/75">{isEn ? 'Games' : 'Juegos'}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                {isEn ? 'Skills practiced' : 'Habilidades practicadas'}
              </h3>
              {SKILL_GROUPS.map((group) => {
                const groupGames = GAME_CATALOG.filter((entry) => group.categories.includes(entry.category));
                const max = groupGames.reduce((sum, entry) => sum + entry.levels, 0);
                const done = groupGames.reduce(
                  (sum, entry) => sum + Object.keys(state.games[entry.key].starsByLevel).length,
                  0,
                );
                const pct = max > 0 ? Math.round((done / max) * 100) : 0;
                return (
                  <div key={group.id}>
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-100">
                      <span>{isEn ? group.labelEn : group.labelEs}</span>
                      <span>{done}/{max}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#091812]">
                      <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 space-y-3 border-t border-[#1f3a2e] pt-5">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#1f3a2e] bg-[#091812] px-4 py-3 text-sm font-semibold">
                <span>{isEn ? 'Auto advance to next level (3s)' : 'Avance automático al siguiente nivel (3 s)'}</span>
                <input
                  type="checkbox"
                  checked={state.autoAdvance}
                  onChange={(event) => setAutoAdvance(event.target.checked)}
                  className="h-5 w-5 accent-emerald-400"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#1f3a2e] bg-[#091812] px-4 py-3 text-sm font-semibold">
                <span>{isEn ? 'Mute game sounds' : 'Silenciar sonidos de juego'}</span>
                <input
                  type="checkbox"
                  checked={state.audioMuted}
                  onChange={() => toggleMute()}
                  className="h-5 w-5 accent-emerald-400"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
