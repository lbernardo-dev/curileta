export interface WordChallenge {
  mode: 'word' | 'sentence';
  avatar: string;
  avatarName: string;
  hintEs: string;
  hintEn: string;
  tokensEs: string[];
  tokensEn: string[];
}

export const WORD_LEVELS: WordChallenge[] = [
  { mode: 'word', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Brilla en el cielo del bosque', hintEn: 'Shines in the forest sky', tokensEs: ['S', 'O', 'L'], tokensEn: ['S', 'U', 'N'] },
  { mode: 'word', avatar: '/images/characters/avatars/lulu.webp', avatarName: 'Lulú', hintEs: 'Cae suave en invierno', hintEn: 'Falls softly in winter', tokensEs: ['N', 'I', 'E', 'V', 'E'], tokensEn: ['S', 'N', 'O', 'W'] },
  { mode: 'word', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Lo usa Curileta para no perderse', hintEn: 'Curileta uses it to find the way', tokensEs: ['M', 'A', 'P', 'A'], tokensEn: ['M', 'A', 'P'] },
  { mode: 'word', avatar: '/images/characters/avatars/pez-volador.webp', avatarName: 'Glub', hintEs: 'Donde nadan los peces voladores', hintEn: 'Where flying fish swim', tokensEs: ['M', 'A', 'R'], tokensEn: ['S', 'E', 'A'] },
  { mode: 'word', avatar: '/images/characters/avatars/bao.webp', avatarName: 'Bao', hintEs: 'Ilumina la noche junto a la luna', hintEn: 'Lights up the night sky', tokensEs: ['E', 'S', 'T', 'R', 'E', 'L', 'L', 'A'], tokensEn: ['S', 'T', 'A', 'R'] },
  { mode: 'word', avatar: '/images/characters/avatars/quetzal.webp', avatarName: 'Quetzal', hintEs: 'Hogar mágico de la expedición', hintEn: 'Magical home of the expedition', tokensEs: ['B', 'O', 'S', 'Q', 'U', 'E'], tokensEn: ['F', 'O', 'R', 'E', 'S', 'T'] },
  { mode: 'word', avatar: '/images/characters/avatars/pompon.webp', avatarName: 'Pompón', hintEs: 'El mejor amigo de Curileta', hintEn: 'Curileta’s best friend', tokensEs: ['P', 'O', 'M', 'P', 'O', 'N'], tokensEn: ['P', 'O', 'M', 'P', 'O', 'N'] },
  { mode: 'word', avatar: '/images/characters/avatars/lola.webp', avatarName: 'Lola', hintEs: 'Tiene siete colores tras la lluvia', hintEn: 'Seven colors after the rain', tokensEs: ['A', 'R', 'C', 'O', 'I', 'R', 'I', 'S'], tokensEn: ['R', 'A', 'I', 'N', 'B', 'O', 'W'] },
  { mode: 'word', avatar: '/images/characters/avatars/gino.webp', avatarName: 'Gino', hintEs: 'Señala siempre hacia el norte', hintEn: 'Always points north', tokensEs: ['B', 'R', 'U', 'J', 'U', 'L', 'A'], tokensEn: ['C', 'O', 'M', 'P', 'A', 'S', 'S'] },
  { mode: 'word', avatar: '/images/characters/avatars/emi.webp', avatarName: 'Emi', hintEs: 'Viaja dentro de un sobre con sello', hintEn: 'Travels inside an envelope', tokensEs: ['C', 'A', 'R', 'T', 'A'], tokensEn: ['L', 'E', 'T', 'T', 'E', 'R'] },
  { mode: 'word', avatar: '/images/characters/avatars/cobaya.webp', avatarName: 'Cobaya', hintEs: 'Lleva cuadernos y lápices en la espalda', hintEn: 'Carries notebooks on your back', tokensEs: ['M', 'O', 'C', 'H', 'I', 'L', 'A'], tokensEn: ['B', 'A', 'C', 'K', 'P', 'A', 'C', 'K'] },
  { mode: 'word', avatar: '/images/characters/avatars/zipi-bot.webp', avatarName: 'Zipi-Bot', hintEs: 'Nuestro gran viaje por el planeta', hintEn: 'Our big trip around the world', tokensEs: ['A', 'V', 'E', 'N', 'T', 'U', 'R', 'A'], tokensEn: ['A', 'D', 'V', 'E', 'N', 'T', 'U', 'R', 'E'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Ordena la frase sobre Curileta', hintEn: 'Order the sentence about Curileta', tokensEs: ['Curileta', 'explora', 'el', 'mundo'], tokensEn: ['Curileta', 'explores', 'the', 'world'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/pompon.webp', avatarName: 'Pompón', hintEs: 'Ordena la frase sobre Pompón', hintEn: 'Order the sentence about Pompón', tokensEs: ['Pompón', 'lee', 'una', 'carta'], tokensEn: ['Pompón', 'reads', 'a', 'letter'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/bao.webp', avatarName: 'Bao', hintEs: 'Ordena la frase de la aventura', hintEn: 'Order the adventure sentence', tokensEs: ['La', 'brújula', 'guía', 'nuestro', 'viaje'], tokensEn: ['The', 'compass', 'guides', 'our', 'journey'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/emi.webp', avatarName: 'Emi', hintEs: 'Ordena el mensaje del atlas', hintEn: 'Order the atlas message', tokensEs: ['Cada', 'lugar', 'guarda', 'una', 'historia'], tokensEn: ['Every', 'place', 'holds', 'a', 'story'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/quetzal.webp', avatarName: 'Quetzal', hintEs: 'Ordena la pista de la selva', hintEn: 'Order the jungle clue', tokensEs: ['Quetzal', 'vuela', 'sobre', 'la', 'selva'], tokensEn: ['Quetzal', 'flies', 'above', 'the', 'jungle'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/lulu.webp', avatarName: 'Lulú', hintEs: 'Ordena el recuerdo de invierno', hintEn: 'Order the winter memory', tokensEs: ['Luces', 'verdes', 'bailan', 'en', 'Islandia'], tokensEn: ['Green', 'lights', 'dance', 'in', 'Iceland'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/lola.webp', avatarName: 'Lola', hintEs: 'Ordena la frase del bosque', hintEn: 'Order the forest sentence', tokensEs: ['Los', 'amigos', 'comparten', 'su', 'merienda'], tokensEn: ['The', 'friends', 'share', 'their', 'snack'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/gino.webp', avatarName: 'Gino', hintEs: 'Ordena la frase del mar', hintEn: 'Order the sea sentence', tokensEs: ['Pequeños', 'barcos', 'cruzan', 'el', 'océano'], tokensEn: ['Little', 'boats', 'cross', 'the', 'ocean'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/basset.webp', avatarName: 'Basset', hintEs: 'Ordena la frase del cuaderno', hintEn: 'Order the notebook sentence', tokensEs: ['Dibujamos', 'sellos', 'de', 'cada', 'país', 'nuevo'], tokensEn: ['We', 'draw', 'stamps', 'from', 'every', 'country'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/joey.webp', avatarName: 'Joey', hintEs: 'Ordena la frase de la costa', hintEn: 'Order the coast sentence', tokensEs: ['Los', 'canguros', 'saltan', 'bajo', 'el', 'sol'], tokensEn: ['Kangaroos', 'hop', 'under', 'the', 'bright', 'sun'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/zipi-bot.webp', avatarName: 'Zipi-Bot', hintEs: 'Reto difícil: ordena la frase completa', hintEn: 'Hard challenge: order the full sentence', tokensEs: ['Zipi-Bot', 'guarda', 'mapas', 'secretos', 'en', 'su', 'mochila', 'azul'], tokensEn: ['Zipi-Bot', 'keeps', 'secret', 'maps', 'inside', 'his', 'blue', 'backpack'] },
  { mode: 'sentence', avatar: '/images/characters/avatars/curileta.webp', avatarName: 'Curileta', hintEs: 'Desafío final: la gran lección de Curileta', hintEn: 'Final challenge: Curileta’s big lesson', tokensEs: ['Después', 'de', 'recorrer', 'el', 'mundo', 'el', 'mayor', 'tesoro', 'es', 'volver'], tokensEn: ['After', 'traveling', 'across', 'the', 'world', 'the', 'greatest', 'treasure', 'is', 'home'] },
];
