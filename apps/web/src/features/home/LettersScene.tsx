'use client';

import { ContentImage } from '@/components/ContentImage';
import React, { useState } from 'react';
import { Locale } from '@curileta/i18n';
import type { LetterItem } from '@curileta/cms';
import { CharacterAvatarImage } from '@/components/CharacterAvatarImage';
import { SectionEmblem } from '@/components/SectionEmblem';
import { analytics } from '@curileta/analytics';
import {
  Camera,
  CaretLeft,
  CaretRight,
  EnvelopeSimple,
  Heart,
  LockKey,
  MapPin,
  Stamp,
} from '@phosphor-icons/react';

interface LettersSceneProps {
  locale: Locale;
  letters: LetterItem[];
}

const POSTMARKS_EN: Record<string, string> = {
  mexico: 'TEOTIHUACÁN • 19.69°N • LETTER 01',
  peru: 'MACHU PICCHU • 2,430m • LETTER 02',
  egipto: 'GIZA • NILE VALLEY • LETTER 03',
  islandia: 'REYKJAVÍK • 64.96°N • LETTER 04',
  japon: 'TOKYO • SHINKANSEN • LETTER 05',
  australia: 'OUTBACK • ULURU • LETTER 06',
  'nueva-zelanda': 'WAITOMO • HOBBITON • LETTER 07',
  china: 'GREAT WALL • 21,000km • LETTER 08',
  italia: 'FLORENCE • PISA • LETTER 09',
  francia: 'PARIS • EIFFEL TOWER • LETTER 10',
  'espana-regreso': 'ENCHANTED FOREST • HEART • LETTER 11',
};

const PHOTO_TAGS_EN: Record<string, string> = {
  'ORIGEN DEL CHICLE': 'GUM’S ORIGINS', 'MONEDA ANCESTRAL': 'ANCIENT CURRENCY',
  'VOLCÁN ENANO': 'TINY VOLCANO', BIODIVERSIDAD: 'BIODIVERSITY',
  'MISTERIO ANDINO': 'ANDEAN MYSTERY', 'PARIENTES DE POMPÓN': 'POMPÓN’S COUSINS',
  'AGUA SAGRADA': 'SACRED WATER', 'INVENTO EGIPCIO': 'EGYPTIAN INVENTION',
  'GUÍA DEL DESIERTO': 'DESERT GUIDE', 'MAGIA VOLCÁNICA': 'VOLCANIC MAGIC',
  'CIELO MÁGICO': 'MAGIC IN THE SKY', 'FUERZA PURA': 'PURE STRENGTH',
  'INVENTO CURIOSO': 'CURIOUS INVENTION', 'VOLCÁN SAGRADO': 'SACRED VOLCANO',
  'FUTURO Y TRADICIÓN': 'FUTURE & TRADITION', 'PUZZLE VIVIENTE': 'A LIVING PUZZLE',
  'CORAZÓN ROJO': 'RED HEART', 'COLOR MÁGICO': 'MAGIC COLORS',
  'CONSTELACIÓN SUBTERRÁNEA': 'UNDERGROUND CONSTELLATION', 'REINO DIMINUTO': 'TINY KINGDOM',
  'GUÍA NATURAL': 'NATURE’S GUIDE', 'MURALLA INFINITA': 'ENDLESS WALL',
  'TRAZOS SAGRADOS': 'SACRED STROKES', 'ARTE DEL TÉ': 'THE ART OF TEA',
  'EL MEJOR HELADO': 'THE BEST GELATO', 'EQUILIBRIO MÁGICO': 'MAGIC BALANCE',
  'CIUDAD SOBRE AGUA': 'CITY ON THE WATER', 'ESTIRAMIENTO MATINAL': 'MORNING STRETCH',
  'SABOR A NUBES': 'A TASTE OF CLOUDS', 'PALACIO REAL': 'ROYAL PALACE',
  'MAPA DEL CORAZÓN': 'MAP OF THE HEART', 'TIERRA DE HISTORIAS': 'LAND OF STORIES',
  'EL MAYOR TESORO': 'THE GREATEST TREASURE',
};

export const LettersScene: React.FC<LettersSceneProps> = ({ locale, letters = [] }) => {
  const [selectedLetterId, setSelectedLetterId] = useState<string>(letters[0]?.id || 'mexico');
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);

  const selectedIndex = letters.findIndex((l) => l.id === selectedLetterId);
  const activeIndex = selectedIndex < 0 ? 0 : selectedIndex;
  const letter = letters[activeIndex] || letters[0];

  const handlePrev = () => {
    if (!letters.length) return;
    const prev = (activeIndex - 1 + letters.length) % letters.length;
    setSelectedLetterId(letters[prev].id);
    setActivePhotoIndex(0);
    analytics.track({ name: 'letter_open', properties: { letterId: letters[prev].id } });
  };

  const handleNext = () => {
    if (!letters.length) return;
    const next = (activeIndex + 1) % letters.length;
    setSelectedLetterId(letters[next].id);
    setActivePhotoIndex(0);
    analytics.track({ name: 'letter_open', properties: { letterId: letters[next].id } });
  };

  if (!letter) {
    return null;
  }

  const isEn = locale === 'en';
  const isCensored = letter.publicationStatus === 'censored';
  const postmark = isEn ? POSTMARKS_EN[letter.id] || letter.postmark : letter.postmark;
  const activePhoto = letter.photos[activePhotoIndex];
  const activePhotoIsCensored = isCensored || activePhoto?.visibility === 'censored';

  return (
    <section id="escena-cartas" className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-24 text-[var(--landing-ink)] sm:px-8 sm:py-28 lg:px-12">
      <div className="mx-auto max-w-7xl">
        {/* Encabezado */}
        <div className="mx-auto mb-14 max-w-3xl text-center">
          <SectionEmblem icon={EnvelopeSimple} tone="amber" label={isEn ? "Expedition's mail chest" : 'Baúl postal de la expedición'} />
          <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
            {isEn ? 'Letters to Pompón.' : 'Cartas a Pompón.'}{' '}
            <span className="block text-amber-300">
              {isEn ? 'Words that crossed oceans.' : 'Palabras que cruzaron océanos.'}
            </span>
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--landing-ink-muted)] sm:text-lg">
            {isEn
              ? '«Don’t be sad, Pompón: I will write to you whenever I reach a new land». Read all the genuine letters written by Curileta from across the globe.'
              : '«No estés triste, Pompón: te enviaré una carta siempre que llegue a un nuevo sitio». Lee las cartas auténticas escritas por Curileta desde cada rincón del planeta.'}
          </p>
        </div>

        {/* Carrusel de Sobres / Selector de Cartas */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2 pb-2">
          {letters.map((item, idx) => {
            const isSelected = item.id === selectedLetterId;
            const countryName = item.country[locale] || item.country.es;
            return (
            <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedLetterId(item.id);
                  setActivePhotoIndex(0);
                  analytics.track({ name: 'letter_open', properties: { letterId: item.id } });
                }}
                className={`flex-shrink-0 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-2 border cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/20 scale-105 font-bold'
                    : 'bg-white dark:bg-[#181818] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#313131] hover:border-amber-400/50 hover:bg-amber-50/50 dark:hover:bg-[#272727]'
                }`}
              >
                <span className="font-mono text-xs opacity-70">#{idx + 1}</span>
                <span>{countryName}</span>
              </button>
            );
          })}
        </div>

        {/* Escaparate Central: la carta física y sus recuerdos */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Columna Izquierda: Carta Postal estilo Parchment (7 cols) */}
          <article key={letter.id} className="letter-page relative flex origin-left flex-col overflow-hidden rounded-lg border border-[#dcc8a2] bg-[#fffaf0] p-6 shadow-[0_18px_52px_rgba(103,77,39,0.15)] [transform-style:preserve-3d] before:pointer-events-none before:absolute before:inset-3 before:rounded-md before:border before:border-[#eadcc2] before:content-[''] sm:p-10 lg:col-span-7 lg:h-full lg:min-h-[50rem] lg:[transform:rotateY(2deg)]">
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-2 bg-[#eadcc2]/70" />
            {/* Trama de matasellos vintage de fondo */}
            <div className="pointer-events-none absolute right-5 top-5 z-0 opacity-80 sm:right-7 sm:top-7">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-dashed border-amber-700/40 flex flex-col items-center justify-center p-2 transform rotate-12">
                <span className="text-xs sm:text-xs font-bold uppercase text-amber-800 text-center leading-tight">
                  {postmark}
                </span>
                <Stamp className="w-5 h-5 sm:w-6 sm:h-6 text-amber-800 my-0.5" />
                <span className="text-xs font-mono text-amber-800">CURILETA POST</span>
              </div>
            </div>

            {/* Sello Postal Oficial */}
            {isCensored && (
              <div className="absolute left-6 top-6 z-20 inline-flex -rotate-3 items-center gap-2 rounded-md border-2 border-rose-800 bg-[#272727] px-3 py-2 text-xs font-bold uppercase tracking-widest text-rose-200 shadow-lg sm:left-10 sm:top-8">
                <LockKey className="h-4 w-4" />
                <span>{isEn ? 'Classified document' : 'Documento clasificado'}</span>
              </div>
            )}
            <div className={`relative z-10 mb-8 flex items-start justify-between pr-16 sm:pr-24 ${isCensored ? 'pt-12 sm:pt-16' : ''}`}>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase bg-amber-100 text-amber-900 border border-amber-300">
                  <MapPin className="w-3 h-3 text-amber-700" />
                  <span>{letter.city[locale] || letter.city.es}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#33291e]">
                  {letter.country[locale] || letter.country.es}
                </h3>
              </div>

              {/* Sello troquelado */}
              <div
                className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg shadow-lg flex flex-col items-center justify-between p-2 border-2 border-dashed border-white transform rotate-3"
                style={{ backgroundColor: letter.postageColor }}
              >
                <span className="text-xs font-bold text-white uppercase tracking-tighter">AIR MAIL</span>
                <span className="text-xl sm:text-2xl">🦎</span>
                <span className="text-xs font-mono font-bold text-white">0{letter.order}¢</span>
              </div>
            </div>

            {letter.episodeUrl && (
              <a href={letter.episodeUrl} target="_blank" rel="noreferrer" className="relative z-10 mb-2 inline-flex min-h-10 w-fit items-center rounded-lg px-3 py-2 text-sm font-semibold text-rose-800 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-rose-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2">
                {isEn ? 'Watch the related episode on YouTube' : 'Ver el episodio relacionado en YouTube'}
              </a>
            )}

            {/* Cuerpo Manuscrito de la Carta */}
            <div className="relative z-10 my-6 border-y border-[#d8c49d] py-6 text-base leading-relaxed text-[#473b2c] sm:text-lg lg:flex-1">
              {isCensored ? (
                <div className="relative flex h-full min-h-72 flex-col justify-between gap-6 overflow-hidden rounded-lg border border-[#858477] bg-[#e7e3d8] p-6 text-[#252a27] shadow-inner sm:p-8" aria-label={isEn ? 'The letter text is classified' : 'El texto de la carta está clasificado'}>
                  <div aria-hidden="true" className="pointer-events-none absolute inset-2 border border-[#c2bdaf]" />
                  <div className="relative flex items-center justify-between border-b border-[#a8a394] pb-3 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#626358]">
                    <span>{isEn ? 'Expedition archive' : 'Archivo de expedición'}</span>
                    <span>FOLIO {String(letter.order).padStart(2, '0')}</span>
                  </div>
                  <div className="relative flex flex-wrap items-center justify-between gap-5">
                    <div className="max-w-md">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#9a3434]">{isEn ? 'Restricted access · sealed file' : 'Acceso restringido · archivo sellado'}</p>
                      <h4 className="text-2xl font-bold uppercase leading-tight tracking-wide text-[#252a27] sm:text-3xl">{isEn ? 'Classified letter' : 'Carta clasificada'}</h4>
                      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#56574e]">{isEn ? 'The full message remains sealed until the expedition reveals its story.' : 'El mensaje completo permanece bajo sello hasta que la expedición revele su historia.'}</p>
                    </div>
                    <div aria-hidden="true" className="flex h-24 w-24 rotate-[-9deg] flex-col items-center justify-center rounded-full border-[3px] border-[#a13c36]/75 text-center text-xs font-bold uppercase leading-tight tracking-[0.15em] text-[#9a3434]">
                      <LockKey className="mb-1 h-5 w-5" />
                      <span>{isEn ? 'SEALED' : 'BAJO SELLO'}</span>
                      <span>{isEn ? 'DO NOT OPEN' : 'NO ABRIR'}</span>
                    </div>
                  </div>
                  <div className="relative space-y-3 border-y border-[#a8a394] py-5" aria-hidden="true">
                    <div className="flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#626358]"><span className="w-20 shrink-0">{isEn ? 'Message' : 'Mensaje'}</span><span className="h-3 flex-1 rounded-sm bg-[#252a27]" /></div>
                    <div className="flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#626358]"><span className="w-20 shrink-0">{isEn ? 'Coordinates' : 'Coordenadas'}</span><span className="h-3 w-4/5 rounded-sm bg-[#252a27]" /></div>
                    <div className="flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#626358]"><span className="w-20 shrink-0">{isEn ? 'Discovery' : 'Hallazgo'}</span><span className="h-3 w-11/12 rounded-sm bg-[#252a27]" /></div>
                    <div className="flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#626358]"><span className="w-20 shrink-0">{isEn ? 'Signature' : 'Firma'}</span><span className="h-3 w-2/3 rounded-sm bg-[#252a27]" /></div>
                  </div>
                  <div className="relative flex items-center justify-between gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#626358]">
                    <span>{isEn ? 'Original held in the forest archive' : 'Original custodiado en el archivo del bosque'}</span>
                    <span className="shrink-0 text-[#9a3434]">{isEn ? 'CLASSIFIED' : 'CLASIFICADO'}</span>
                  </div>
                </div>
              ) : (
                <>
                  <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="none" viewBox="0 0 800 400">
                    <defs>
                      <pattern id="letter-paper-rules" width="800" height="36" patternUnits="userSpaceOnUse">
                        <path d="M0 35.5H800" fill="none" stroke="#bba77e" strokeOpacity=".28" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="800" height="400" fill="url(#letter-paper-rules)" />
                    <path d="M36 0V400" fill="none" stroke="#c77b68" strokeOpacity=".22" strokeWidth="1" />
                  </svg>
                  <div className="relative space-y-4 pl-3 sm:pl-6">
                    {letter.audioUrl && (
                      <div className="rounded-xl border border-amber-300/70 bg-amber-50/90 p-3 font-sans">
                        <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                          🎧 {isEn ? 'Listen to this letter' : 'Escuchar carta narrada'}
                        </p>
                        <audio key={letter.audioUrl} controls preload="none" src={letter.audioUrl} className="h-9 w-full" />
                      </div>
                    )}
                    <p className="font-sans text-lg font-bold text-amber-800">
                      {letter.greeting[locale] || letter.greeting.es}
                    </p>
                    {(letter.body[locale] || letter.body.es).map((paragraph, pIdx) => (
                      <p key={pIdx} className="leading-relaxed">{paragraph}</p>
                    ))}
                    <p className="pt-2 font-sans text-sm font-bold text-amber-900">
                      {letter.signOff[locale] || letter.signOff.es}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Controles de Navegación de Cartas */}
            <div className="relative z-10 flex items-center justify-between pt-2 lg:mt-auto">
              <button
                onClick={handlePrev}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CaretLeft className="w-4 h-4" />
                <span>{isEn ? 'Previous Letter' : 'Carta Anterior'}</span>
              </button>

              <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                {activeIndex + 1} / {letters.length}
              </span>

              <button
                onClick={handleNext}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>{isEn ? 'Next Letter' : 'Siguiente Carta'}</span>
                <CaretRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Columna Derecha: Fotos Polaroid Adjuntas en el Sobre (5 cols) */}
          <aside className="flex flex-col gap-6 lg:col-span-5 lg:h-full lg:min-h-[50rem]">
            <div className="flex flex-col rounded-[2rem] border border-slate-200 bg-white/80 p-6 shadow-xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-8 lg:flex-1">
              <div className="flex items-center justify-between mb-4">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-amber-700 dark:text-amber-400 tracking-wider">
                  <Camera className="w-4 h-4 text-amber-500" />
                  <span>{isEn ? 'Photos Attached in Envelope' : 'Fotos Adjuntas en el Sobre'}</span>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {letter.photos.length} {isCensored ? (isEn ? 'sealed files' : 'archivos sellados') : (isEn ? 'snapshots' : 'polaroids')}
                </span>
              </div>

              {/* Selector de Polaroid */}
              <div className="mt-4 flex gap-2">
                {letter.photos.map((photo, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    aria-pressed={activePhotoIndex === pIdx}
                    onClick={() => setActivePhotoIndex(pIdx)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activePhotoIndex === pIdx
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isCensored || photo.visibility === 'censored'
                      ? (isEn ? `Sealed file #${pIdx + 1}` : `Archivo sellado #${pIdx + 1}`)
                      : (isEn ? `Photo #${pIdx + 1}` : `Foto #${pIdx + 1}`)}
                  </button>
                ))}
              </div>

              {/* Polaroid Activa */}
              {activePhoto ? (
                <div className="mt-6 rounded-lg border border-[#e3d7bd] bg-[#fffdf7] p-4 text-slate-900 shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-rotate-1 lg:my-auto">
                  {activePhotoIsCensored ? (
                    <>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-[#39413b] bg-[#77766b] text-[#f1eee5]" aria-label={isEn ? 'Classified, heavily blurred field photo' : 'Foto de campo clasificada y muy difuminada'}>
                      {activePhoto.imageUrl ? (
                        <ContentImage src={activePhoto.imageUrl} alt={isEn ? 'Heavily blurred classified field photo' : 'Foto de campo clasificada y muy difuminada'} className="absolute inset-[-8%] h-[116%] w-[116%] scale-110 object-cover blur-2xl saturate-50" />
                      ) : (
                        <div aria-hidden="true" className="absolute inset-0 bg-[#77766b]" />
                      )}
                      <div aria-hidden="true" className="absolute inset-0 bg-[#20251f]/65" />
                      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white/90 sm:inset-x-5 sm:top-5">
                        <span>{isEn ? 'Recovered field image' : 'Imagen de campo recuperada'}</span>
                        <span className="rounded-sm border border-white/40 px-2 py-1">{isEn ? 'File sealed' : 'Archivo sellado'}</span>
                      </div>
                      <div aria-hidden="true" className="absolute inset-x-[8%] top-[39%] h-3 -rotate-2 rounded-sm bg-[#161a17]/90 shadow-[0_8px_0_rgba(22,26,23,0.82),0_-8px_0_rgba(22,26,23,0.82)]" />
                      <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 rotate-[-11deg] flex-col items-center justify-center rounded-full border-[3px] border-[#e0b39d]/90 text-center text-xs font-bold uppercase leading-tight tracking-[0.16em] text-[#ffe3d5] shadow-lg sm:h-28 sm:w-28">
                        <LockKey className="mb-1 h-5 w-5" />
                        <span>{isEn ? 'Classified' : 'Clasificado'}</span>
                        <span>{isEn ? 'Do not disclose' : 'No revelar'}</span>
                      </div>
                      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
                        <div>
                          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-white/75">{isEn ? 'Expedition evidence' : 'Evidencia de expedición'}</p>
                          <p className="mt-1 text-sm font-bold uppercase tracking-[0.08em]">{isEn ? 'Contents withheld' : 'Contenido reservado'}</p>
                        </div>
                        <span className="rounded-sm bg-[#a13c36] px-2 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white">{String(letter.order).padStart(2, '0')} / {String(activePhotoIndex + 1).padStart(2, '0')}</span>
                      </div>
                    </div>
                    <p className="pt-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      {isEn ? 'The blur is only a clue. The original stays sealed until the expedition tells its story.' : 'El desenfoque es solo una pista. El original seguirá bajo sello hasta que la expedición cuente su historia.'}
                    </p>
                    </>
                  ) : (
                  <>
                  <div className="relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-md border border-[#d8c7a5] bg-[#dce8e2] p-4 text-[#344236]">
                    {activePhoto.imageUrl ? (
                      <ContentImage
                        src={activePhoto.imageUrl}
                        alt={activePhoto.title[locale] || activePhoto.title.es}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#dce8e2]" />
                        <div aria-hidden="true" className="pointer-events-none absolute right-[12%] top-[14%] h-12 w-12 rounded-full bg-[#f4c66b] shadow-[0_0_0_12px_rgba(244,198,107,0.16)]" />
                        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 right-0 h-3/5 bg-[#9bb39b] [clip-path:polygon(0_54%,24%_22%,42%_52%,66%_10%,100%_44%,100%_100%,0_100%)]" />
                        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 right-0 h-[32%] bg-[#526f59] [clip-path:polygon(0_35%,26%_0,55%_48%,79%_12%,100%_40%,100%_100%,0_100%)]" />
                      </>
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <span className="self-start rounded-full bg-[#fffaf0] px-2 py-1 text-xs font-mono font-bold uppercase text-[#4f4634] shadow-sm">
                        {isEn ? activePhoto.tagEn || PHOTO_TAGS_EN[activePhoto.tag] || activePhoto.tag : activePhoto.tag}
                      </span>
                      {!activePhoto.imageUrl && <Camera aria-hidden="true" className="h-5 w-5 text-[#fffaf0] drop-shadow" />}
                    </div>
                    <div className="relative z-10 rounded-md bg-[#fffaf0]/95 px-3 py-2 shadow-sm">
                      <h4 className="text-lg font-bold leading-tight text-[#263b30]">
                        {activePhoto.title[locale] || activePhoto.title.es}
                      </h4>
                      <p className="mt-1 text-xs font-medium text-[#6d604b]">
                        {isEn ? "Curileta's Secret Field Journal" : 'Cuaderno Secreto de Curileta'}
                      </p>
                    </div>
                  </div>
                  <div className="pt-3">
                    <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                      «{activePhoto.fact[locale] || activePhoto.fact.es}»
                    </p>
                  </div>
                  </>
                  )}
                </div>
              ) : (
                <div className="mt-6 flex min-h-64 flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-[#414141]">
                  <Camera className="h-8 w-8 text-slate-500" />
                  <p className="mt-3 text-sm font-semibold">{isEn ? 'No photos are attached' : 'Esta carta todavía no tiene fotos'}</p>
                </div>
              )}
            </div>

            {/* Cuadro de Amistad y Hogar con el avatar de Pompón */}
            <div className="border border-white/10 bg-[var(--landing-surface)] rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-xl dark:shadow-2xl relative overflow-hidden group">
              <div className="flex items-center gap-4 mb-4">
                <div className="relative h-20 w-20 shrink-0 rounded-full bg-amber-400/80 p-1 shadow-xl transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 sm:h-24 sm:w-24">
                  <div className="h-full w-full overflow-hidden rounded-full bg-slate-950">
                    <CharacterAvatarImage
                      slug="pompon"
                      name="Pompón"
                      alt={isEn ? 'Portrait of Pompón' : 'Retrato de Pompón'}
                      size={96}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-sky-200 dark:bg-sky-950 text-sky-800 dark:text-sky-300 mb-1 border border-sky-400/40">
                    <Heart className="w-3 h-3 fill-current text-rose-500" />
                    <span>{isEn ? "THE FOREST'S AIRMAIL CHEST" : 'EL BUZÓN POSTAL DEL BOSQUE'}</span>
                  </div>
                  <h4 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                    {isEn ? "Pompón's Treasure" : 'El Tesoro de Pompón'}
                  </h4>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                    {isEn ? '«Every letter is a piece of the world in my paws»' : '«Cada carta es un trocito de mundo en mis patitas»'}
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[var(--landing-ink-muted)] leading-relaxed">
                {isEn
                  ? 'Pompón guards every envelope in his hand-carved oak chest under the great tree. Each stamp is a fulfilled promise: traveling five continents to return home and hug those you love.'
                  : 'Pompón custodia cada sobre en su buzón de roble tallado bajo el gran árbol. Cada sello es una promesa cumplida: explorar los cinco continentes para volver y abrazar a quien más quieres en el hogar.'}
              </p>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
                <span>{isEn ? 'Complete Postal Collection' : 'Colección Postal Completa'}</span>
                <span className="font-mono bg-amber-100 dark:bg-slate-950 px-2.5 py-1 rounded-full border border-amber-300 dark:border-slate-700">
                  {letters.length} {isEn ? 'Sealed Envelopes' : 'Sobres Sellados'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
