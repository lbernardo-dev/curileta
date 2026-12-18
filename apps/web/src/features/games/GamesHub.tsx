'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Award, Compass, Gamepad2, Globe, Map, Palette, Pencil, Sparkles, Star, Trophy, Volume2, VolumeX } from 'lucide-react';
import { ArcadeFlightGame } from './ArcadeFlightGame';
import { ColorsNumbersGame } from './ColorsNumbersGame';
import { setGameAudioMuted } from './gameAudio';
import {
  createInitialProgress,
  loadGamesProgress,
  saveGamesProgress,
  type GameKey,
  type GamesProgressState,
} from './gameProgress';
import { GeographyGame } from './GeographyGame';
import { LabyrinthGame } from './LabyrinthGame';
import { TracingGame } from './TracingGame';
import { WordSentenceGame } from './WordSentenceGame';

interface ScoreRow {
  id: string;
  game_key: GameKey;
  nickname: string;
  score: number;
  level: number;
  created_at: string;
}

const GAME_CARDS: Array<{
  key: GameKey;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  levels: number;
  icon: typeof Map;
}> = [
  { key: 'labyrinth', titleEs: 'Laberintos del Bosque', titleEn: 'Forest Mazes', subtitleEs: 'Encuentra a Pompón', subtitleEn: 'Find Pompón', levels: 6, icon: Map },
  { key: 'tracing', titleEs: 'Trazos Mágicos', titleEn: 'Magic Tracing', subtitleEs: 'Letras y números', subtitleEn: 'Letters & numbers', levels: 10, icon: Pencil },
  { key: 'words', titleEs: 'Palabras y Oraciones', titleEn: 'Words & Sentences', subtitleEs: 'Lectura y orden', subtitleEn: 'Reading & order', levels: 8, icon: Sparkles },
  { key: 'colors-numbers', titleEs: 'Colores y Números', titleEn: 'Colors & Numbers', subtitleEs: 'Mezclas y sumas', subtitleEn: 'Mixing & counting', levels: 8, icon: Palette },
  { key: 'geography', titleEs: 'Atlas Secreto', titleEn: 'Secret Atlas', subtitleEs: 'Países del viaje', subtitleEn: 'World stops', levels: 8, icon: Globe },
  { key: 'arcade', titleEs: 'Vuelo de Curileta', titleEn: 'Curileta’s Flight', subtitleEs: 'Arcade de cartas', subtitleEn: 'Letter arcade', levels: 6, icon: Gamepad2 },
];

export function GamesHub({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const [activeGame, setActiveGame] = useState<GameKey>('labyrinth');
  const [progress, setProgress] = useState<GamesProgressState>(() => createInitialProgress());
  const [progressHydrated, setProgressHydrated] = useState(false);
  const [muted, setMuted] = useState(false);
  const [scores, setScores] = useState<ScoreRow[]>([]);
  const [savingScore, setSavingScore] = useState(false);
  const [scoreFeedback, setScoreFeedback] = useState('');

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setProgress(loadGamesProgress());
      setProgressHydrated(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/games/scores?gameKey=${encodeURIComponent(activeGame)}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.scores)) {
          setScores(data.scores);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeGame]);

  const totalStars = useMemo(() => {
    return Object.values(progress.games).reduce(
      (sum, entry) => sum + Object.values(entry.starsByLevel).reduce((a, b) => a + b, 0),
      0,
    );
  }, [progress]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameAudioMuted(next);
  };

  const handleNicknameChange = (nickname: string) => {
    setProgress((current) => {
      const next = { ...current, nickname: nickname.slice(0, 24) };
      saveGamesProgress(next);
      return next;
    });
  };

  const handleLevelComplete = useCallback(
    (gameKey: GameKey, level: number, stars: number, scoreEarned: number) => {
      setProgress((current) => {
        const entry = current.games[gameKey];
        const prevStars = entry.starsByLevel[level] || 0;
        const maxLevels = GAME_CARDS.find((g) => g.key === gameKey)?.levels || 10;
        const nextUnlocked = Math.min(maxLevels, Math.max(entry.unlockedLevel, level + 1));
        const nextBest = Math.max(entry.bestScore, scoreEarned);
        const nextState: GamesProgressState = {
          ...current,
          games: {
            ...current.games,
            [gameKey]: {
              unlockedLevel: nextUnlocked,
              bestScore: nextBest,
              starsByLevel: {
                ...entry.starsByLevel,
                [level]: Math.max(prevStars, stars),
              },
            },
          },
        };
        saveGamesProgress(nextState);
        return nextState;
      });
    },
    [],
  );

  const handleSaveScore = async () => {
    const entry = progress.games[activeGame];
    if (entry.bestScore <= 0) return;
    setSavingScore(true);
    setScoreFeedback('');
    try {
      const response = await fetch('/api/games/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameKey: activeGame,
          nickname: progress.nickname || (isEn ? 'Explorer' : 'Explorador'),
          score: entry.bestScore,
          level: entry.unlockedLevel,
        }),
      });
      const data = await response.json();
      if (data.saved && Array.isArray(data.scores)) {
        setScores(data.scores);
        setScoreFeedback(isEn ? 'Score saved to leaderboard!' : '¡Puntuación guardada en la tabla!');
      } else {
        setScoreFeedback(isEn ? 'Saved locally on your device.' : 'Guardado en tu dispositivo.');
      }
    } catch {
      setScoreFeedback(isEn ? 'Saved locally on your device.' : 'Guardado en tu dispositivo.');
    } finally {
      setSavingScore(false);
    }
  };

  const activeEntry = progress.games[activeGame];

  return (
    <div className="space-y-8">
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
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#414141] bg-[#181818] px-3.5 text-xs font-semibold text-slate-200 hover:border-emerald-400"
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          <span>{muted ? (isEn ? 'Sound off' : 'Sin sonido') : (isEn ? 'Sound on' : 'Con sonido')}</span>
        </button>
      </section>

      {/* Game Selector */}
      <nav aria-label={isEn ? 'Choose a game' : 'Elige un juego'} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_CARDS.map((card) => {
          const Icon = card.icon;
          const entry = progress.games[card.key];
          const isSelected = activeGame === card.key;
          const starsEarned = Object.values(entry.starsByLevel).reduce((a, b) => a + b, 0);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setActiveGame(card.key);
                setScoreFeedback('');
              }}
              className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all duration-300 ${
                isSelected
                  ? 'border-emerald-400 bg-[#133225] text-white shadow-lg ring-2 ring-emerald-400/30'
                  : 'border-[#313131] bg-[#1F1F1F] text-slate-200 hover:border-emerald-500/40 hover:bg-[#252525]'
              }`}
            >
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isSelected ? 'bg-emerald-500 text-slate-950' : 'bg-[#272727] text-emerald-300'}`}>
                <Icon className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base font-bold">{isEn ? card.titleEn : card.titleEs}</p>
                <p className="truncate text-xs text-slate-400">{isEn ? card.subtitleEn : card.subtitleEs} · {card.levels} {isEn ? 'levels' : 'niveles'}</p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold">
                  <span className="text-emerald-300">{isEn ? 'Lvl' : 'Niv'} {entry.unlockedLevel}/{card.levels}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-300">
                    <Star className="h-3 w-3 fill-current" /> {starsEarned}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Game + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section key={`${activeGame}-${progressHydrated ? 'hydrated' : 'init'}`} className="rounded-3xl border border-[#313131] bg-[#12261d] p-5 shadow-2xl sm:p-7">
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
            disabled={activeEntry.bestScore <= 0 || savingScore}
            onClick={() => void handleSaveScore()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Award className="h-4 w-4" />
            <span>{savingScore ? (isEn ? 'Saving…' : 'Guardando…') : (isEn ? 'Save my score' : 'Guardar mi puntuación')}</span>
          </button>

          {scoreFeedback && <p role="status" className="text-center text-xs font-semibold text-emerald-300">{scoreFeedback}</p>}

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
