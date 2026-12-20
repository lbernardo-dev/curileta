import type { GameKey, GamesProgressState } from '../gameProgress';

const ALL_GAME_KEYS: readonly GameKey[] = [
  'labyrinth',
  'tracing',
  'words',
  'colors-numbers',
  'geography',
  'arcade',
  'memory',
  'music',
  'pattern',
  'shadows',
  'catch',
  'math-visual',
];

export interface AchievementDefinition {
  id: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  icon: 'star' | 'compass' | 'trophy' | 'music' | 'book' | 'sparkle';
  isUnlocked: (state: GamesProgressState) => boolean;
}

export function countTotalStars(state: GamesProgressState): number {
  let total = Math.max(0, state.bonusStars ?? 0);
  for (const key of ALL_GAME_KEYS) {
    for (const stars of Object.values(state.games[key].starsByLevel)) {
      total += stars;
    }
  }
  return total;
}

export function countCompletedLevels(state: GamesProgressState): number {
  let total = 0;
  for (const key of ALL_GAME_KEYS) {
    total += Object.keys(state.games[key].starsByLevel).length;
  }
  return total;
}

export function countPlayedGames(state: GamesProgressState): number {
  let total = 0;
  for (const key of ALL_GAME_KEYS) {
    const entry = state.games[key];
    if (entry.unlockedLevel > 1 || entry.bestScore > 0 || Object.keys(entry.starsByLevel).length > 0) {
      total += 1;
    }
  }
  return total;
}

function hasCompletedLevelsIn(state: GamesProgressState, gameKey: GameKey, minLevels: number): boolean {
  return Object.keys(state.games[gameKey].starsByLevel).length >= minLevels;
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'first-level',
    titleEs: 'Primer paso',
    titleEn: 'First step',
    descriptionEs: 'Completa tu primer nivel en cualquier juego.',
    descriptionEn: 'Complete your first level in any game.',
    icon: 'sparkle',
    isUnlocked: (state) => countCompletedLevels(state) >= 1,
  },
  {
    id: 'five-levels',
    titleEs: 'Explorador en marcha',
    titleEn: 'Explorer on the move',
    descriptionEs: 'Completa 5 niveles entre todos los juegos.',
    descriptionEn: 'Complete 5 levels across all games.',
    icon: 'compass',
    isUnlocked: (state) => countCompletedLevels(state) >= 5,
  },
  {
    id: 'ten-stars',
    titleEs: 'Coleccionista de estrellas',
    titleEn: 'Star collector',
    descriptionEs: 'Reúne 10 estrellas en tus aventuras.',
    descriptionEn: 'Gather 10 stars across your adventures.',
    icon: 'star',
    isUnlocked: (state) => countTotalStars(state) >= 10,
  },
  {
    id: 'thirty-stars',
    titleEs: 'Cielo brillante',
    titleEn: 'Bright sky',
    descriptionEs: 'Reúne 30 estrellas jugando con Curileta y Pompón.',
    descriptionEn: 'Gather 30 stars playing with Curileta and Pompón.',
    icon: 'star',
    isUnlocked: (state) => countTotalStars(state) >= 30,
  },
  {
    id: 'maze-guide',
    titleEs: 'Guía del bosque',
    titleEn: 'Forest guide',
    descriptionEs: 'Supera 3 niveles de Laberintos del Bosque.',
    descriptionEn: 'Clear 3 levels of Forest Mazes.',
    icon: 'compass',
    isUnlocked: (state) => hasCompletedLevelsIn(state, 'labyrinth', 3),
  },
  {
    id: 'word-builder',
    titleEs: 'Amigo de las palabras',
    titleEn: 'Word builder',
    descriptionEs: 'Supera 3 niveles de Palabras y Oraciones.',
    descriptionEn: 'Clear 3 levels of Words & Sentences.',
    icon: 'book',
    isUnlocked: (state) => hasCompletedLevelsIn(state, 'words', 3),
  },
  {
    id: 'orchestra-friend',
    titleEs: 'Amigo de la música',
    titleEn: 'Music friend',
    descriptionEs: 'Supera 3 niveles de Orquesta de Curileta.',
    descriptionEn: 'Clear 3 levels of Curileta’s Orchestra.',
    icon: 'music',
    isUnlocked: (state) => hasCompletedLevelsIn(state, 'music', 3),
  },
  {
    id: 'world-traveler',
    titleEs: 'Viajero del atlas',
    titleEn: 'Atlas traveler',
    descriptionEs: 'Supera 3 niveles de Atlas Secreto.',
    descriptionEn: 'Clear 3 levels of Secret Atlas.',
    icon: 'compass',
    isUnlocked: (state) => hasCompletedLevelsIn(state, 'geography', 3),
  },
  {
    id: 'variety-explorer',
    titleEs: 'Curioso del universo',
    titleEn: 'Universe explorer',
    descriptionEs: 'Juega y completa niveles en al menos 6 juegos distintos.',
    descriptionEn: 'Complete levels in at least 6 different games.',
    icon: 'trophy',
    isUnlocked: (state) => countPlayedGames(state) >= 6,
  },
  {
    id: 'all-games',
    titleEs: 'Campeón de Curileta',
    titleEn: 'Curileta champion',
    descriptionEs: 'Completa al menos un nivel en los 12 juegos.',
    descriptionEn: 'Complete at least one level in all 12 games.',
    icon: 'trophy',
    isUnlocked: (state) => countPlayedGames(state) >= ALL_GAME_KEYS.length,
  },
] as const;

export function getUnlockedAchievementIds(state: GamesProgressState): string[] {
  return ACHIEVEMENTS.filter((item) => item.isUnlocked(state)).map((item) => item.id);
}
