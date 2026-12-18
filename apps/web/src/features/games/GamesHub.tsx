'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Award, Compass, Star, Trophy, Volume2, VolumeX } from 'lucide-react';
import { ArcadeFlightGame } from './ArcadeFlightGame';
import { CatchGame } from './CatchGame';
import { ColorsNumbersGame } from './ColorsNumbersGame';
import { ConfettiCelebration } from './ConfettiCelebration';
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
  created_at: string;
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

export function GamesHub({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const [activeGame, setActiveGame] = useState<GameKey>('labyrinth');
  const [progress, setProgress] = useState<GamesProgressState>(() => createInitialProgress());
  const [progressHydrated, setProgressHydrated] = useState(false);
  const [muted, setMuted] = useState(false);
  const [scores, setScores] = useState<ScoreRow[]>([]);
  const [savingScore, setSavingScore] = useState(false);
  const [scoreFeedback, setScoreFeedback] = useState('');
  const [celebratingGameTitle, setCelebratingGameTitle] = useState<string | null>(null);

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
      const card = GAME_CARDS.find((g) => g.key === gameKey);
      const maxLevels = card?.levels || 18;

      if (level >= maxLevels && card) {
        setCelebratingGameTitle(isEn ? card.titleEn : card.titleEs);
      }

      setProgress((current) => {
        const entry = current.games[gameKey];
        const prevStars = entry.starsByLevel[level] || 0;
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
    [isEn],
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
      <ConfettiCelebration
        open={Boolean(celebratingGameTitle)}
        locale={locale}
        gameTitle={celebratingGameTitle || ''}
        onClose={() => setCelebratingGameTitle(null)}
      />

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

      {/* Visual Photo Game Selector */}
      <nav aria-label={isEn ? 'Choose a game' : 'Elige un juego'} className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {GAME_CARDS.map((card) => {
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
              className={`group overflow-hidden rounded-2xl border text-left transition-all duration-300 ${
                isSelected
                  ? 'border-emerald-400 bg-[#133225] text-white shadow-xl ring-2 ring-emerald-400/40 scale-[1.01]'
                  : 'border-[#313131] bg-[#1F1F1F] text-slate-100 hover:border-emerald-500/50 hover:bg-[#252525]'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#12261d]">
                <Image
                  src={card.image}
                  alt={isEn ? card.titleEn : card.titleEs}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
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
