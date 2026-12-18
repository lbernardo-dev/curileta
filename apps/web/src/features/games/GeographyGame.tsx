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
];

export function GeographyGame({ locale, initialLevel, unlockedLevel, onLevelComplete }: GeographyGameProps) {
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
  }, [stop.options, choose, won, level, totalLevels, selectLevel]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {isEn ? `Secret Atlas · Stop ${level}/${totalLevels}` : `Atlas Secreto · Parada ${level}/${totalLevels}`}
          </h3>
          <p className="text-sm text-slate-300">
            {isEn ? 'Read the clue and guess which country Curileta is visiting!' : 'Lee la pista y adivina qué país está visitando Curileta.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.map((_, idx) => {
            const lvl = idx + 1;
            const locked = lvl > unlockedLevel;
            return (
              <button
                key={lvl}
                type="button"
                disabled={locked}
                onClick={() => selectLevel(lvl)}
                className={`h-10 w-10 rounded-xl text-xs font-bold transition ${
                  lvl === level
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : locked
                      ? 'cursor-not-allowed bg-white/5 text-slate-500'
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
