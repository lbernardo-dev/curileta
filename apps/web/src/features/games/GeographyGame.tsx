'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Sparkles } from 'lucide-react';
import { playError, playLevelUp } from './gameAudio';
import { GameGuidePanel } from './GameGuidePanel';

interface GeographyGameProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
  paused?: boolean;
}

interface GeoStop {
  badge: string;
  avatar: string;
  avatarName: string;
  clueEs: string;
  clueEn: string;
  factEs: string;
  factEn: string;
  options: Array<{ id: string; labelEs: string; labelEn: string }>;
  correctId: string;
}

const LEVELS: GeoStop[] = [
  {
    badge: '🇲🇽',
    avatar: '/images/characters/avatars/quetzal.webp',
    avatarName: 'Quetzal',
    clueEs: 'Curileta prueba cacao caliente y ve pirámides antiguas rodeadas de selva y mariposas.',
    clueEn: 'Curileta tastes warm cacao and sees ancient pyramids surrounded by jungle and butterflies.',
    factEs: '¡En México nació el chocolate hace miles de años!',
    factEn: 'Chocolate originated in Mexico thousands of years ago!',
    options: [
      { id: 'mexico', labelEs: 'México', labelEn: 'Mexico' },
      { id: 'italy', labelEs: 'Italia', labelEn: 'Italy' },
      { id: 'iceland', labelEs: 'Islandia', labelEn: 'Iceland' },
    ],
    correctId: 'mexico',
  },
  {
    badge: '🇪🇬',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    clueEs: 'Entre dunas doradas del desierto se alzan grandes pirámides y el río Nilo.',
    clueEn: 'Among golden desert dunes rise great pyramids and the Nile River.',
    factEs: 'Las pirámides de Egipto tienen más de 4.500 años.',
    factEn: 'The Egyptian pyramids are over 4,500 years old.',
    options: [
      { id: 'japan', labelEs: 'Japón', labelEn: 'Japan' },
      { id: 'egypt', labelEs: 'Egipto', labelEn: 'Egypt' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
    ],
    correctId: 'egypt',
  },
  {
    badge: '🇯🇵',
    avatar: '/images/characters/avatars/bao.webp',
    avatarName: 'Bao',
    clueEs: 'Flores rosas de cerezo, trenes súper rápidos y el volcán Monte Fuji al fondo.',
    clueEn: 'Pink cherry blossoms, super-fast trains, and Mount Fuji in the distance.',
    factEs: 'En Japón saludan con una reverencia llamada ojigi.',
    factEn: 'In Japan people greet each other with a polite bow called ojigi.',
    options: [
      { id: 'japan', labelEs: 'Japón', labelEn: 'Japan' },
      { id: 'australia', labelEs: 'Australia', labelEn: 'Australia' },
      { id: 'france', labelEs: 'Francia', labelEn: 'France' },
    ],
    correctId: 'japan',
  },
  {
    badge: '🇵🇪',
    avatar: '/images/characters/avatars/cobaya.webp',
    avatarName: 'Cobaya',
    clueEs: 'Llamas simpáticas caminan por altas montañas hasta una ciudad inca entre nubes.',
    clueEn: 'Friendly llamas walk through high mountains up to an Inca city in the clouds.',
    factEs: 'Machu Picchu está en lo alto de los Andes en Perú.',
    factEn: 'Machu Picchu sits high in the Andes mountains of Peru.',
    options: [
      { id: 'china', labelEs: 'China', labelEn: 'China' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
      { id: 'spain', labelEs: 'España', labelEn: 'Spain' },
    ],
    correctId: 'peru',
  },
  {
    badge: '🇮🇸',
    avatar: '/images/characters/avatars/lulu.webp',
    avatarName: 'Lulú',
    clueEs: 'Luces verdes bailan en el cielo nocturno junto a géiseres y cascadas heladas.',
    clueEn: 'Green lights dance in the night sky beside geysers and icy waterfalls.',
    factEs: 'En Islandia se pueden ver auroras boreales en invierno.',
    factEn: 'In Iceland you can see the northern lights in winter.',
    options: [
      { id: 'iceland', labelEs: 'Islandia', labelEn: 'Iceland' },
      { id: 'egypt', labelEs: 'Egipto', labelEn: 'Egypt' },
      { id: 'mexico', labelEs: 'México', labelEn: 'Mexico' },
    ],
    correctId: 'iceland',
  },
  {
    badge: '🇦🇺',
    avatar: '/images/characters/avatars/canguro-mama.webp',
    avatarName: 'Canguro',
    clueEs: 'Cuando en España es invierno, aquí es verano y saltan canguros por la costa.',
    clueEn: 'When it is winter in Spain, it is summer here and kangaroos hop by the coast.',
    factEs: 'Australia está en el hemisferio sur, ¡por eso las estaciones van al revés!',
    factEn: 'Australia is in the Southern Hemisphere, so seasons are opposite!',
    options: [
      { id: 'france', labelEs: 'Francia', labelEn: 'France' },
      { id: 'australia', labelEs: 'Australia', labelEn: 'Australia' },
      { id: 'italy', labelEs: 'Italia', labelEn: 'Italy' },
    ],
    correctId: 'australia',
  },
  {
    badge: '🇮🇹',
    avatar: '/images/characters/avatars/gino.webp',
    avatarName: 'Gino',
    clueEs: 'Góndolas navegan por canales románticos y la pizza recién horneada huele delicioso.',
    clueEn: 'Gondolas glide along canals and freshly baked pizza smells delicious.',
    factEs: 'Italia tiene forma de bota en el mapa del mundo.',
    factEn: 'Italy is shaped like a boot on the world map.',
    options: [
      { id: 'italy', labelEs: 'Italia', labelEn: 'Italy' },
      { id: 'japan', labelEs: 'Japón', labelEn: 'Japan' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
    ],
    correctId: 'italy',
  },
  {
    badge: '🇫🇷',
    avatar: '/images/characters/avatars/emi.webp',
    avatarName: 'Emi',
    clueEs: 'Una torre altísima de hierro brilla por la noche junto al río Sena.',
    clueEn: 'A tall iron tower sparkles at night beside the Seine River.',
    factEs: 'La Torre Eiffel de París mide más de 300 metros.',
    factEn: 'The Eiffel Tower in Paris stands over 300 meters tall.',
    options: [
      { id: 'china', labelEs: 'China', labelEn: 'China' },
      { id: 'france', labelEs: 'Francia', labelEn: 'France' },
      { id: 'iceland', labelEs: 'Islandia', labelEn: 'Iceland' },
    ],
    correctId: 'france',
  },
  {
    badge: '🇨🇳',
    avatar: '/images/characters/avatars/bao.webp',
    avatarName: 'Bao',
    clueEs: 'Osos panda comen bambú cerca de una muralla larguísima sobre montañas.',
    clueEn: 'Giant pandas eat bamboo near an enormous wall over the mountains.',
    factEs: 'La Gran Muralla China mide más de 21.000 kilómetros.',
    factEn: 'The Great Wall of China stretches over 21,000 kilometers.',
    options: [
      { id: 'china', labelEs: 'China', labelEn: 'China' },
      { id: 'japan', labelEs: 'Japón', labelEn: 'Japan' },
      { id: 'india', labelEs: 'India', labelEn: 'India' },
    ],
    correctId: 'china',
  },
  {
    badge: '🇪🇸',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    clueEs: 'Naranjos en flor, paella deliciosa y la Alhambra mirando a Sierra Nevada.',
    clueEn: 'Orange blossoms, delicious paella, and the Alhambra facing Sierra Nevada.',
    factEs: 'España es famosa por su historia, costas y huertas de cítricos.',
    factEn: 'Spain is famous for its history, sunny coasts, and citrus orchards.',
    options: [
      { id: 'italy', labelEs: 'Italia', labelEn: 'Italy' },
      { id: 'spain', labelEs: 'España', labelEn: 'Spain' },
      { id: 'greece', labelEs: 'Grecia', labelEn: 'Greece' },
    ],
    correctId: 'spain',
  },
  {
    badge: '🇧🇷',
    avatar: '/images/characters/avatars/quetzal.webp',
    avatarName: 'Quetzal',
    clueEs: 'El río Amazonas cruza la selva tropical más grande de la Tierra.',
    clueEn: 'The Amazon River winds through the largest rainforest on Earth.',
    factEs: 'En Brasil viven miles de aves coloridas como tucanes y guacamayos.',
    factEn: 'Brazil is home to thousands of colorful birds like toucans and macaws.',
    options: [
      { id: 'brazil', labelEs: 'Brasil', labelEn: 'Brazil' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
      { id: 'kenya', labelEs: 'Kenia', labelEn: 'Kenya' },
    ],
    correctId: 'brazil',
  },
  {
    badge: '🇰🇪',
    avatar: '/images/characters/avatars/gino.webp',
    avatarName: 'Gino',
    clueEs: 'Jirafas y elefantes caminan por la sabana al amanecer bajo acacias.',
    clueEn: 'Giraffes and elephants walk across the savannah at sunrise under acacia trees.',
    factEs: 'En Kenia se cuidan grandes reservas naturales para animales salvajes.',
    factEn: 'Kenya protects vast wildlife reserves across the East African savannah.',
    options: [
      { id: 'australia', labelEs: 'Australia', labelEn: 'Australia' },
      { id: 'kenya', labelEs: 'Kenia', labelEn: 'Kenya' },
      { id: 'egypt', labelEs: 'Egipto', labelEn: 'Egypt' },
    ],
    correctId: 'kenya',
  },
  {
    badge: '🇬🇷',
    avatar: '/images/characters/avatars/emi.webp',
    avatarName: 'Emi',
    clueEs: 'Casitas blancas con tejados azules frente al mar Egeo y templos antiguos.',
    clueEn: 'Whitewashed houses with blue domes beside the Aegean Sea and ancient temples.',
    factEs: 'En Grecia nacieron los Juegos Olímpicos hace casi 3.000 años.',
    factEn: 'The Olympic Games began in Greece nearly 3,000 years ago.',
    options: [
      { id: 'greece', labelEs: 'Grecia', labelEn: 'Greece' },
      { id: 'spain', labelEs: 'España', labelEn: 'Spain' },
      { id: 'norway', labelEs: 'Noruega', labelEn: 'Norway' },
    ],
    correctId: 'greece',
  },
  {
    badge: '🇨🇦',
    avatar: '/images/characters/avatars/pompon.webp',
    avatarName: 'Pompón',
    clueEs: 'Bosques de arce rojo, osos polares en el norte y lagos azul turquesa.',
    clueEn: 'Red maple forests, polar bears up north, and turquoise mountain lakes.',
    factEs: 'La hoja de arce es el símbolo de la bandera de Canadá.',
    factEn: 'The maple leaf sits right in the center of Canada’s flag.',
    options: [
      { id: 'canada', labelEs: 'Canadá', labelEn: 'Canada' },
      { id: 'iceland', labelEs: 'Islandia', labelEn: 'Iceland' },
      { id: 'chile', labelEs: 'Chile', labelEn: 'Chile' },
    ],
    correctId: 'canada',
  },
  {
    badge: '🇮🇳',
    avatar: '/images/characters/avatars/lola.webp',
    avatarName: 'Lola',
    clueEs: 'Un palacio de mármol blanco llamado Taj Mahal y especias aromáticas.',
    clueEn: 'A white marble palace called the Taj Mahal and fragrant spices.',
    factEs: 'En India se celebra Diwali, el colorido festival de las luces.',
    factEn: 'India celebrates Diwali, the colorful festival of lights.',
    options: [
      { id: 'india', labelEs: 'India', labelEn: 'India' },
      { id: 'china', labelEs: 'China', labelEn: 'China' },
      { id: 'morocco', labelEs: 'Marruecos', labelEn: 'Morocco' },
    ],
    correctId: 'india',
  },
  {
    badge: '🇳🇴',
    avatar: '/images/characters/avatars/lulu.webp',
    avatarName: 'Lulú',
    clueEs: 'Fiordos profundos entre montañas nevadas y el sol de medianoche en verano.',
    clueEn: 'Deep fjords between snowy cliffs and the midnight sun in summer.',
    factEs: 'En el norte de Noruega el sol no se oculta durante semanas en verano.',
    factEn: 'In northern Norway the sun stays above the horizon for weeks in summer.',
    options: [
      { id: 'norway', labelEs: 'Noruega', labelEn: 'Norway' },
      { id: 'canada', labelEs: 'Canadá', labelEn: 'Canada' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
    ],
    correctId: 'norway',
  },
  {
    badge: '🇲🇦',
    avatar: '/images/characters/avatars/basset.webp',
    avatarName: 'Basset',
    clueEs: 'Zocos llenos de alfombras de colores, té a la menta y dunas del Sáhara.',
    clueEn: 'Colorful markets, mint tea, and golden dunes of the Sahara.',
    factEs: 'Marruecos está al norte de África, muy cerca del estrecho de Gibraltar.',
    factEn: 'Morocco sits in North Africa right across from Spain.',
    options: [
      { id: 'morocco', labelEs: 'Marruecos', labelEn: 'Morocco' },
      { id: 'egypt', labelEs: 'Egipto', labelEn: 'Egypt' },
      { id: 'brazil', labelEs: 'Brasil', labelEn: 'Brazil' },
    ],
    correctId: 'morocco',
  },
  {
    badge: '🇳🇿',
    avatar: '/images/characters/avatars/joey.webp',
    avatarName: 'Joey',
    clueEs: 'Dos islas verdes con aves kiwi que no vuelan y montañas nevadas.',
    clueEn: 'Two green islands with flightless kiwi birds and snowy peaks.',
    factEs: 'En Nueva Zelanda el kiwi es un ave pequeña y nocturna muy querida.',
    factEn: 'New Zealand’s kiwi is a beloved small nocturnal bird.',
    options: [
      { id: 'nz', labelEs: 'Nueva Zelanda', labelEn: 'New Zealand' },
      { id: 'australia', labelEs: 'Australia', labelEn: 'Australia' },
      { id: 'chile', labelEs: 'Chile', labelEn: 'Chile' },
    ],
    correctId: 'nz',
  },
  {
    badge: '🇨🇱',
    avatar: '/images/characters/avatars/cobaya.webp',
    avatarName: 'Cobaya',
    clueEs: 'Un país largo y delgado entre el océano Pacífico y la cordillera de los Andes.',
    clueEn: 'A long, narrow country between the Pacific Ocean and the Andes.',
    factEs: 'En el norte de Chile está Atacama, uno de los cielos más claros para ver estrellas.',
    factEn: 'Northern Chile’s Atacama Desert has some of the clearest stargazing skies.',
    options: [
      { id: 'chile', labelEs: 'Chile', labelEn: 'Chile' },
      { id: 'peru', labelEs: 'Perú', labelEn: 'Peru' },
      { id: 'brazil', labelEs: 'Brasil', labelEn: 'Brazil' },
    ],
    correctId: 'chile',
  },
  {
    badge: '🇲🇬',
    avatar: '/images/characters/avatars/ornitorrinco.webp',
    avatarName: 'Orni',
    clueEs: 'Una gran isla africana famosa por sus lémures de cola anillada y enormes baobabs.',
    clueEn: 'A large African island famous for ring-tailed lemurs and giant baobab trees.',
    factEs: 'Muchos animales de Madagascar no existen en ningún otro lugar del planeta.',
    factEn: 'Many species in Madagascar live nowhere else on Earth.',
    options: [
      { id: 'madagascar', labelEs: 'Madagascar', labelEn: 'Madagascar' },
      { id: 'kenya', labelEs: 'Kenia', labelEn: 'Kenya' },
      { id: 'india', labelEs: 'India', labelEn: 'India' },
    ],
    correctId: 'madagascar',
  },
  {
    badge: '🇹🇭',
    avatar: '/images/characters/avatars/kiki.webp',
    avatarName: 'Kiki',
    clueEs: 'Templos dorados en Bangkok, barcas flotantes con frutas y playas tropicales.',
    clueEn: 'Golden temples in Bangkok, floating fruit markets, and tropical bays.',
    factEs: 'En Tailandia llaman a su país "la tierra de las sonrisas".',
    factEn: 'Thailand is affectionately known as the Land of Smiles.',
    options: [
      { id: 'thailand', labelEs: 'Tailandia', labelEn: 'Thailand' },
      { id: 'japan', labelEs: 'Japón', labelEn: 'Japan' },
      { id: 'china', labelEs: 'China', labelEn: 'China' },
    ],
    correctId: 'thailand',
  },
  {
    badge: '🇧🇹',
    avatar: '/images/characters/avatars/zipi-bot.webp',
    avatarName: 'Zipi-Bot',
    clueEs: 'Reto difícil: pequeño reino en el Himalaya que mide su éxito en Felicidad Nacional Bruta.',
    clueEn: 'Hard challenge: small Himalayan kingdom that measures Gross National Happiness.',
    factEs: 'Bután protege más del 70% de su territorio con bosques.',
    factEn: 'Bhutan protects over 70% of its land as natural forest.',
    options: [
      { id: 'bhutan', labelEs: 'Bután', labelEn: 'Bhutan' },
      { id: 'nepal', labelEs: 'Nepal', labelEn: 'Nepal' },
      { id: 'thailand', labelEs: 'Tailandia', labelEn: 'Thailand' },
    ],
    correctId: 'bhutan',
  },
  {
    badge: '🇦🇶',
    avatar: '/images/characters/avatars/curileta.webp',
    avatarName: 'Curileta',
    clueEs: 'Desafío final: continente helado sin países donde viven pingüinos emperador y científicos.',
    clueEn: 'Final challenge: icy continent with no countries, home to emperor penguins and scientists.',
    factEs: 'La Antártida contiene la mayor reserva de agua dulce congelada del planeta.',
    factEn: 'Antarctica holds most of Earth’s frozen fresh water.',
    options: [
      { id: 'antarctica', labelEs: 'Antártida', labelEn: 'Antarctica' },
      { id: 'iceland', labelEs: 'Islandia', labelEn: 'Iceland' },
      { id: 'norway', labelEs: 'Noruega', labelEn: 'Norway' },
    ],
    correctId: 'antarctica',
  },
];

export function GeographyGame({ locale, initialLevel, unlockedLevel, onLevelComplete, paused = false }: GeographyGameProps) {
  const isEn = locale === 'en';
  const totalLevels = LEVELS.length;
  const [level, setLevel] = useState(Math.min(initialLevel, totalLevels));
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongId, setWrongId] = useState('');

  const stop = LEVELS[level - 1];

  const selectLevel = useCallback((target: number) => {
    setLevel(target);
    setMistakes(0);
    setWon(false);
    setWrongId('');
  }, []);

  const choose = useCallback(
    (optionId: string) => {
      if (won) return;
      if (optionId !== stop.correctId) {
        playError();
        setWrongId(optionId);
        setMistakes((m) => m + 1);
        return;
      }

      setWon(true);
      setWrongId('');
      playLevelUp();
      const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
      onLevelComplete(level, stars, level * 100 + Math.max(20, 90 - mistakes * 25));
    },
    [won, stop.correctId, mistakes, level, onLevelComplete],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3'].includes(e.key)) {
        const opt = stop.options[Number(e.key) - 1];
        if (opt) choose(opt.id);
      } else if ((e.key === 'Enter' || e.key === ' ') && won && level < totalLevels) {
        e.preventDefault();
        selectLevel(level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stop.options, choose, won, level, totalLevels, selectLevel, paused]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Secret Atlas · Stop ${level}` : `Atlas Secreto · Parada ${level}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Read the clue and guess which country Curileta is visiting!' : 'Lee la pista y adivina qué país está visitando Curileta.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.slice(0, Math.min(unlockedLevel, totalLevels)).map((_, idx) => {
            const lvl = idx + 1;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => selectLevel(lvl)}
                className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      <GameGuidePanel
        locale={locale}
        steps={[
          { visual: '🔍', labelEs: 'Lee la pista de viaje que te da el amigo de Curileta.', labelEn: 'Read the travel clue from Curileta’s friend.' },
          { visual: '🌍', labelEs: 'Elige el país correcto tocándolo o pulsando 1, 2 o 3.', labelEn: 'Pick the matching country by tapping or pressing 1, 2, or 3.' },
          { visual: '🧭', labelEs: 'Descubre un dato curioso real de cada parada del mundo.', labelEn: 'Unlock a fun real-world fact at every stop.' },
        ]}
        parentGuide={{
          ageEs: '6 a 12 años.',
          ageEn: 'Ages 6 to 12.',
          skillEs: 'Comprensión lectora, cultura general y geografía del mundo.',
          skillEn: 'Reading comprehension, world cultures, and geography.',
          tipEs: 'Si el peque aún está empezando a leer, léanle la pista en voz alta y pregúntenle qué animal, comida o monumento le da la pista.',
          tipEn: 'If your child is still learning to read, read the clue aloud and ask which animal, food, or landmark gives away the country.',
        }}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0d2219] p-6 sm:p-8 shadow-xl">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/50 bg-[#091913] text-5xl shadow-inner">
            {won ? (
              <span>{stop.badge}</span>
            ) : (
              <Image src={stop.avatar} alt={stop.avatarName} width={96} height={96} className="h-full w-full object-cover" />
            )}
          </div>
          <p className="text-base font-medium leading-7 text-white sm:text-xl">
            “{isEn ? stop.clueEn : stop.clueEs}”
          </p>
        </div>

        <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
          {stop.options.map((opt, idx) => {
            const isCorrect = won && opt.id === stop.correctId;
            const isWrong = wrongId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className={`min-h-16 rounded-2xl border px-4 py-3 text-lg font-bold transition-all active:scale-95 ${
                  isCorrect
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-lg'
                    : isWrong
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : 'border-white/15 bg-white/5 text-white hover:border-emerald-400/50 hover:bg-white/10'
                }`}
              >
                <span>{isEn ? opt.labelEn : opt.labelEs}</span>
                <span className="ml-2 text-xs font-mono opacity-60">[{idx + 1}]</span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          {isEn ? 'Keyboard: press 1, 2 or 3 · Enter: next stop' : 'Teclado: pulsa 1, 2 o 3 · Enter: siguiente parada'}
        </p>

        {won && (
          <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-center">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {isEn ? stop.factEn : stop.factEs}
            </p>
            {level < totalLevels && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => selectLevel(level + 1)}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  {isEn ? `Next stop (${level + 1})` : `Siguiente parada (${level + 1})`} →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
