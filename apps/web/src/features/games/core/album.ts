export interface AlbumCardDefinition {
  id: string;
  titleEs: string;
  titleEn: string;
  captionEs: string;
  captionEn: string;
  image: string;
  requiredStars: number;
}

export const CURILETA_ALBUM_CARDS: readonly AlbumCardDefinition[] = [
  {
    id: 'curileta',
    titleEs: 'Curileta Exploradora',
    titleEn: 'Curileta the Explorer',
    captionEs: 'Lista para descubrir cada rincón del bosque y del mundo.',
    captionEn: 'Ready to explore every corner of the forest and world.',
    image: '/images/characters/avatars/curileta.webp',
    requiredStars: 0,
  },
  {
    id: 'pompon',
    titleEs: 'Pompón Cartero',
    titleEn: 'Pompón the Postman',
    captionEs: 'Guarda todas las cartas de la expedición en su bolsillo.',
    captionEn: 'Keeps every expedition letter safe in his pocket.',
    image: '/images/characters/avatars/pompon.webp',
    requiredStars: 3,
  },
  {
    id: 'bao',
    titleEs: 'Bao el Sabio',
    titleEn: 'Bao the Wise',
    captionEs: 'Cuenta estrellas y equilibra balanzas con calma.',
    captionEn: 'Counts stars and balances scales with patience.',
    image: '/images/characters/avatars/bao.webp',
    requiredStars: 6,
  },
  {
    id: 'quetzal',
    titleEs: 'Quetzal Musical',
    titleEn: 'Musical Quetzal',
    captionEs: 'Silba melodías de colores desde lo alto de los árboles.',
    captionEn: 'Whistles colorful melodies from the treetops.',
    image: '/images/characters/avatars/quetzal.webp',
    requiredStars: 10,
  },
  {
    id: 'lulu',
    titleEs: 'Lulú de las Nieves',
    titleEn: 'Lulú of the Snow',
    captionEs: 'Observa las luces verdes del norte junto a sus amigos.',
    captionEn: 'Watches the northern green lights with her friends.',
    image: '/images/characters/avatars/lulu.webp',
    requiredStars: 15,
  },
  {
    id: 'emi',
    titleEs: 'Emi Mensajera',
    titleEn: 'Emi the Messenger',
    captionEs: 'Colecciona historias y sellos de países lejanos.',
    captionEn: 'Collects stories and stamps from distant lands.',
    image: '/images/characters/avatars/emi.webp',
    requiredStars: 21,
  },
  {
    id: 'lola',
    titleEs: 'Lola Pintora',
    titleEn: 'Lola the Painter',
    captionEs: 'Mezcla colores brillantes después de cada lluvia.',
    captionEn: 'Mixes bright colors after every rain shower.',
    image: '/images/characters/avatars/lola.webp',
    requiredStars: 28,
  },
  {
    id: 'gino',
    titleEs: 'Gino Navegante',
    titleEn: 'Gino the Navigator',
    captionEs: 'Sigue la brújula por ríos y mares tranquilos.',
    captionEn: 'Follows the compass across rivers and calm seas.',
    image: '/images/characters/avatars/gino.webp',
    requiredStars: 36,
  },
  {
    id: 'basset',
    titleEs: 'Basset Rastreador',
    titleEn: 'Basset the Tracker',
    captionEs: 'Encuentra pistas escondidas en cualquier laberinto.',
    captionEn: 'Finds hidden clues inside any maze.',
    image: '/images/characters/avatars/basset.webp',
    requiredStars: 45,
  },
  {
    id: 'joey',
    titleEs: 'Joey Saltarín',
    titleEn: 'Bouncy Joey',
    captionEs: 'Salta por la costa recogiendo frutas frescas.',
    captionEn: 'Hops along the coast gathering fresh fruit.',
    image: '/images/characters/avatars/joey.webp',
    requiredStars: 55,
  },
  {
    id: 'ornitorrinco',
    titleEs: 'Orni Curioso',
    titleEn: 'Curious Orni',
    captionEs: 'Descubre qué sombra se esconde detrás de cada arbusto.',
    captionEn: 'Spots which shadow hides behind every bush.',
    image: '/images/characters/avatars/ornitorrinco.webp',
    requiredStars: 66,
  },
  {
    id: 'zipi-bot',
    titleEs: 'Zipi-Bot Estelar',
    titleEn: 'Starry Zipi-Bot',
    captionEs: 'Guarda los mapas secretos del gran universo Curileta.',
    captionEn: 'Keeps the secret maps of the Curileta universe.',
    image: '/images/characters/avatars/zipi-bot.webp',
    requiredStars: 80,
  },
];

export function getUnlockedAlbumCards(totalStars: number): AlbumCardDefinition[] {
  return CURILETA_ALBUM_CARDS.filter((card) => totalStars >= card.requiredStars);
}
