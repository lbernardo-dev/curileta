import type { Difficulty, GameKey } from './gameProgress';

export type GameCategory = 'logic' | 'language' | 'numbers' | 'world' | 'music' | 'action';

export interface GameCatalogEntry {
  key: GameKey;
  titleEs: string;
  titleEn: string;
  shortTitleEs: string;
  shortTitleEn: string;
  image: string;
  levels: number;
  category: GameCategory;
  descriptionEs: string;
  descriptionEn: string;
}

export const GAME_CATALOG: readonly GameCatalogEntry[] = [
  {
    key: 'labyrinth',
    titleEs: 'Laberintos del Bosque',
    titleEn: 'Forest Mazes',
    shortTitleEs: 'Laberintos',
    shortTitleEn: 'Mazes',
    image: '/images/games/labyrinth.jpg',
    levels: 18,
    category: 'logic',
    descriptionEs: 'Encuentra el camino y recoge estrellas por el bosque de Curileta.',
    descriptionEn: 'Find the path and collect stars through Curileta’s forest.',
  },
  {
    key: 'tracing',
    titleEs: 'Trazos Mágicos',
    titleEn: 'Magic Tracing',
    shortTitleEs: 'Trazos',
    shortTitleEn: 'Tracing',
    image: '/images/games/tracing.jpg',
    levels: 30,
    category: 'language',
    descriptionEs: 'Traza letras y números siguiendo el camino punteado.',
    descriptionEn: 'Trace letters and numbers along the dotted path.',
  },
  {
    key: 'words',
    titleEs: 'Palabras y Oraciones',
    titleEn: 'Words & Sentences',
    shortTitleEs: 'Palabras',
    shortTitleEn: 'Words',
    image: '/images/games/words.jpg',
    levels: 24,
    category: 'language',
    descriptionEs: 'Ordena letras y palabras para formar palabras y oraciones.',
    descriptionEn: 'Arrange letters and words to build words and sentences.',
  },
  {
    key: 'colors-numbers',
    titleEs: 'Colores y Números',
    titleEn: 'Colors & Numbers',
    shortTitleEs: 'Colores y números',
    shortTitleEn: 'Colors & numbers',
    image: '/images/games/colors-numbers.jpg',
    levels: 23,
    category: 'numbers',
    descriptionEs: 'Mezcla colores y resuelve retos sencillos de conteo y operaciones.',
    descriptionEn: 'Mix colors and solve simple counting and arithmetic challenges.',
  },
  {
    key: 'geography',
    titleEs: 'Atlas Secreto',
    titleEn: 'Secret Atlas',
    shortTitleEs: 'Atlas',
    shortTitleEn: 'Atlas',
    image: '/images/games/geography.jpg',
    levels: 23,
    category: 'world',
    descriptionEs: 'Adivina países y lugares con pistas visuales y de texto.',
    descriptionEn: 'Guess countries and places from visual and text clues.',
  },
  {
    key: 'arcade',
    titleEs: 'Vuelo de Curileta',
    titleEn: 'Curileta’s Flight',
    shortTitleEs: 'Vuelo',
    shortTitleEn: 'Flight',
    image: '/images/games/arcade.jpg',
    levels: 18,
    category: 'action',
    descriptionEs: 'Ayuda a Curileta a volar, recoger cartas y esquivar nubes.',
    descriptionEn: 'Help Curileta fly, collect letters and dodge storm clouds.',
  },
  {
    key: 'memory',
    titleEs: 'Parejas del Bosque',
    titleEn: 'Forest Memory',
    shortTitleEs: 'Parejas',
    shortTitleEn: 'Memory',
    image: '/images/games/memory.jpg',
    levels: 18,
    category: 'logic',
    descriptionEs: 'Encuentra todas las parejas de amigos iguales con pocos intentos.',
    descriptionEn: 'Find every matching friend pair in as few moves as possible.',
  },
  {
    key: 'music',
    titleEs: 'Orquesta de Curileta',
    titleEn: 'Curileta’s Orchestra',
    shortTitleEs: 'Orquesta',
    shortTitleEn: 'Orchestra',
    image: '/images/games/music.jpg',
    levels: 18,
    category: 'music',
    descriptionEs: 'Escucha la melodía y repite la secuencia de notas en orden.',
    descriptionEn: 'Listen to the melody and repeat the note sequence in order.',
  },
  {
    key: 'pattern',
    titleEs: 'Serie Mágica',
    titleEn: 'Magic Sequence',
    shortTitleEs: 'Series',
    shortTitleEn: 'Sequences',
    image: '/images/games/pattern.jpg',
    levels: 18,
    category: 'logic',
    descriptionEs: 'Descubre qué personaje continúa la serie mágica.',
    descriptionEn: 'Work out which character comes next in the magic pattern.',
  },
  {
    key: 'shadows',
    titleEs: '¿Quién se esconde?',
    titleEn: 'Who’s Hiding?',
    shortTitleEs: 'Sombras',
    shortTitleEn: 'Shadows',
    image: '/images/games/shadows.jpg',
    levels: 18,
    category: 'logic',
    descriptionEs: 'Reconoce al personaje de Curileta por su silueta.',
    descriptionEn: 'Recognize each Curileta character from their silhouette.',
  },
  {
    key: 'catch',
    titleEs: 'Lluvia de Frutas y Sellos',
    titleEn: 'Harvest Catch',
    shortTitleEs: 'Atrapa',
    shortTitleEn: 'Catch',
    image: '/images/games/catch.jpg',
    levels: 18,
    category: 'action',
    descriptionEs: 'Atrapa frutas, estrellas y sellos mientras esquivas las rocas.',
    descriptionEn: 'Catch fruit, stars and stamps while dodging rocks.',
  },
  {
    key: 'math-visual',
    titleEs: 'Balanza del Bosque',
    titleEn: 'Forest Scale',
    shortTitleEs: 'Balanza',
    shortTitleEn: 'Scale',
    image: '/images/games/math-visual.jpg',
    levels: 18,
    category: 'numbers',
    descriptionEs: 'Cuenta, suma y resta con la balanza visual del bosque.',
    descriptionEn: 'Count, add and subtract with the forest’s visual scale.',
  },
] as const;

export const GAME_CATALOG_BY_KEY: Record<GameKey, GameCatalogEntry> = GAME_CATALOG.reduce(
  (acc, entry) => {
    acc[entry.key] = entry;
    return acc;
  },
  {} as Record<GameKey, GameCatalogEntry>,
);

export const DIFFICULTY_LABELS: Record<Difficulty, { es: string; en: string }> = {
  explorer: { es: 'Explorador', en: 'Explorer' },
  adventurer: { es: 'Aventurero', en: 'Adventurer' },
  expert: { es: 'Experto', en: 'Expert' },
};
