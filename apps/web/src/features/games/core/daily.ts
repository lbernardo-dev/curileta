import type { GameKey, GamesProgressState } from '../gameProgress';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStringToSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const DAILY_ENTRIES: ReadonlyArray<{
  key: GameKey;
  titleEs: string;
  titleEn: string;
  goalEs: string;
  goalEn: string;
}> = [
  { key: 'labyrinth', titleEs: 'Laberintos del Bosque', titleEn: 'Forest Mazes', goalEs: 'Resuelve un laberinto recogiendo estrellas.', goalEn: 'Solve a maze while collecting stars.' },
  { key: 'tracing', titleEs: 'Trazos Mágicos', titleEn: 'Magic Tracing', goalEs: 'Completa un trazo mágico con calma.', goalEn: 'Complete one magic trace carefully.' },
  { key: 'words', titleEs: 'Palabras y Oraciones', titleEn: 'Words & Sentences', goalEs: 'Forma una palabra o una oración completa.', goalEn: 'Build one word or complete sentence.' },
  { key: 'colors-numbers', titleEs: 'Colores y Números', titleEn: 'Colors & Numbers', goalEs: 'Supera un reto de colores y números.', goalEn: 'Clear one colors and numbers challenge.' },
  { key: 'geography', titleEs: 'Atlas Secreto', titleEn: 'Secret Atlas', goalEs: 'Descubre un destino nuevo en el Atlas Secreto.', goalEn: 'Discover a new place in Secret Atlas.' },
  { key: 'arcade', titleEs: 'Vuelo de Curileta', titleEn: 'Curileta’s Flight', goalEs: 'Vuela con Curileta y recoge las cartas del nivel.', goalEn: 'Fly with Curileta and collect the level letters.' },
  { key: 'memory', titleEs: 'Parejas del Bosque', titleEn: 'Forest Memory', goalEs: 'Encuentra todas las parejas de amigos en una partida.', goalEn: 'Match every pair of friends in one round.' },
  { key: 'music', titleEs: 'Orquesta de Curileta', titleEn: 'Curileta’s Orchestra', goalEs: 'Escucha y repite una melodía de la orquesta.', goalEn: 'Listen to and repeat one orchestra melody.' },
  { key: 'pattern', titleEs: 'Serie Mágica', titleEn: 'Magic Sequence', goalEs: 'Completa una serie mágica sin perder la pista.', goalEn: 'Complete one magic sequence.' },
  { key: 'shadows', titleEs: '¿Quién se esconde?', titleEn: 'Who’s Hiding?', goalEs: 'Adivina quién se esconde detrás de cada silueta.', goalEn: 'Guess who is hiding behind each silhouette.' },
  { key: 'catch', titleEs: 'Lluvia de Frutas y Sellos', titleEn: 'Harvest Catch', goalEs: 'Atrapa frutas y sellos esquivando las rocas.', goalEn: 'Catch fruit and stamps while dodging rocks.' },
  { key: 'math-visual', titleEs: 'Balanza del Bosque', titleEn: 'Forest Scale', goalEs: 'Equilibra la balanza del bosque en un nivel.', goalEn: 'Balance the forest scale in one level.' },
];

export interface DailyChallenge {
  dateKey: string;
  gameKey: GameKey;
  titleEs: string;
  titleEn: string;
  goalEs: string;
  goalEn: string;
  rewardStars: number;
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates a calm, optional daily challenge deterministically from the
 * calendar date. Uses no streaks, no penalties for skipping, and no personal data.
 */
export function getDailyChallenge(date: Date = new Date()): DailyChallenge {
  const dateKey = formatLocalDateKey(date);
  const rng = createSeededRandom(hashStringToSeed(`curileta-daily:${dateKey}`));
  const index = Math.floor(rng() * DAILY_ENTRIES.length);
  const entry = DAILY_ENTRIES[index] ?? DAILY_ENTRIES[0]!;

  return {
    dateKey,
    gameKey: entry.key,
    titleEs: entry.titleEs,
    titleEn: entry.titleEn,
    goalEs: entry.goalEs,
    goalEn: entry.goalEn,
    rewardStars: 3,
  };
}

/**
 * Grants the optional daily challenge reward once per local day when the
 * player finishes any level of the featured game. Purely additive: it never
 * subtracts stars or blocks play.
 */
export function applyDailyChallengeBonus(
  state: GamesProgressState,
  completedGameKey: GameKey,
  date: Date = new Date(),
): { state: GamesProgressState; awarded: number; dailyChallenge: DailyChallenge } {
  const dailyChallenge = getDailyChallenge(date);
  if (completedGameKey !== dailyChallenge.gameKey || state.dailyBonusDate === dailyChallenge.dateKey) {
    return { state, awarded: 0, dailyChallenge };
  }
  return {
    state: {
      ...state,
      bonusStars: (state.bonusStars ?? 0) + dailyChallenge.rewardStars,
      dailyBonusDate: dailyChallenge.dateKey,
    },
    awarded: dailyChallenge.rewardStars,
    dailyChallenge,
  };
}
