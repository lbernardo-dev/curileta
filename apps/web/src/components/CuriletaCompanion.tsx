'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ChatCircleDots, Sparkle, X } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';
import { useSeasonalTheme } from '@/providers/SeasonalThemeProvider';

const STORAGE_KEY = 'curileta-companion-minimized';

const SECTION_TIPS: Array<{
  selector: string;
  es: string;
  en: string;
}> = [
  {
    selector: '#hero-scene',
    es: '¡Hola! Soy Curileta. ¿Listo para dar la vuelta al mundo juntos?',
    en: 'Hi! I am Curileta. Ready to travel around the world together?',
  },
  {
    selector: '#videos-destacados',
    es: 'Aquí tienes nuestros últimos capítulos y especiales de YouTube.',
    en: 'Here are our latest YouTube episodes and seasonal specials.',
  },
  {
    selector: '#mundo-3d',
    es: 'Gira el globo 3D y toca los destinos para descubrir cada aventura.',
    en: 'Spin the 3D globe and tap any destination to explore each adventure.',
  },
  {
    selector: '#personajes',
    es: 'Conoce a Pompón y a todos mis amigos viajeros por el mundo.',
    en: 'Meet Pompon and all my traveling friends around the world.',
  },
  {
    selector: '#libros',
    es: '¡Mira mi libro oficial de 80 páginas con toda la ruta ilustrada!',
    en: 'Check out my official 80-page illustrated round-the-world book!',
  },
  {
    selector: '#descargables-home',
    es: 'Láminas, máscaras y cartas listas para imprimir gratis en familia.',
    en: 'Free printable masks, coloring sheets, and letters for families.',
  },
  {
    selector: '#acertijos-home',
    es: '¿Adivinas el acertijo de esta temporada? ¡Tengo una pista para ti!',
    en: 'Can you solve this season’s riddle? I have a clue ready for you!',
  },
];

export function CuriletaCompanion({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const { isSeasonalActive, themeKey } = useSeasonalTheme();
  const [minimized, setMinimized] = useState(true);
  const [activeTipIndex, setActiveTipIndex] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'false') {
        const id = window.requestAnimationFrame(() => setMinimized(false));
        return () => window.cancelAnimationFrame(id);
      }
    } catch {
      // Keep minimized by default
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (minimized) return;
    const observers: IntersectionObserver[] = [];

    SECTION_TIPS.forEach((tip, index) => {
      const el = document.querySelector(tip.selector);
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setActiveTipIndex(index);
          }
        },
        { threshold: 0.35 },
      );
      observer.observe(el);
      observers.push(observer);
    });

    return () => observers.forEach((obs) => obs.disconnect());
  }, [minimized]);

  const toggleMinimized = (next: boolean) => {
    setMinimized(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Ignore storage restrictions
    }
  };

  const currentTip = SECTION_TIPS[activeTipIndex] || SECTION_TIPS[0];
  const isChristmas = isSeasonalActive && themeKey === 'christmas';

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => toggleMinimized(false)}
        aria-label={isEn ? 'Open Curileta guide' : 'Abrir guía de Curileta'}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-400/60 bg-slate-950/90 p-1 shadow-2xl backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <Image
          src="/images/characters/curileta-main.webp"
          alt="Curileta"
          width={48}
          height={48}
          className="h-full w-full rounded-full object-cover"
        />
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
          <ChatCircleDots size={12} weight="fill" />
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label={isEn ? 'Curileta interactive companion' : 'Curileta te acompaña'}
      className="fixed bottom-5 right-5 z-40 flex max-w-[300px] items-end gap-2.5"
    >
      <div className="relative rounded-2xl border border-white/15 bg-slate-950/92 px-4 py-3 text-xs leading-relaxed text-white shadow-2xl backdrop-blur-xl">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
            <Sparkle size={12} weight="fill" />
            <span>{isChristmas ? (isEn ? 'Christmas Curileta' : 'Curileta Navideña') : 'Curileta'}</span>
          </span>
          <button
            type="button"
            onClick={() => toggleMinimized(true)}
            aria-label={isEn ? 'Minimize Curileta guide' : 'Minimizar guía'}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={13} weight="bold" />
          </button>
        </div>
        <p className="text-white/90">{isEn ? currentTip.en : currentTip.es}</p>
        <button
          type="button"
          onClick={() => setActiveTipIndex((idx) => (idx + 1) % SECTION_TIPS.length)}
          className="mt-2 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
        >
          {isEn ? 'Next tip →' : 'Siguiente pista →'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setActiveTipIndex((idx) => (idx + 1) % SECTION_TIPS.length)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width - 0.5) * 16;
          const y = ((e.clientY - rect.top) / rect.height - 0.5) * -16;
          setTilt({ x, y });
        }}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        aria-label={isEn ? 'Curileta tip' : 'Consejo de Curileta'}
        style={{
          transform: `perspective(600px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)`,
        }}
        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-emerald-400/70 bg-slate-900 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-95"
      >
        <Image
          src="/images/characters/curileta-main.webp"
          alt="Curileta"
          width={64}
          height={64}
          className="h-full w-full object-cover"
        />
      </button>
    </aside>
  );
}
