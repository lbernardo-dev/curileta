'use client';

import React, { useEffect, useState } from 'react';
import type { Locale } from '@curileta/i18n';

interface ChapterRailProps {
  locale: Locale;
}

const CHAPTERS = [
  { id: 'hero-scene', es: 'Inicio', en: 'Start' },
  { id: 'videos-destacados', es: 'Episodios', en: 'Episodes' },
  { id: 'escena-mapa', es: 'El mundo', en: 'The world' },
  { id: 'escena-personajes', es: 'Amigos', en: 'Friends' },
  { id: 'escena-libros', es: 'Libros', en: 'Books' },
  { id: 'escena-cartas', es: 'Cartas', en: 'Letters' },
  { id: 'cierre-expedicion', es: 'Cierre', en: 'Home' },
] as const;

export function ChapterRail({ locale }: ChapterRailProps) {
  const [activeId, setActiveId] = useState<string>('hero-scene');

  useEffect(() => {
    const sections = CHAPTERS.map((chapter) => document.getElementById(chapter.id)).filter(
      (section): section is HTMLElement => Boolean(section)
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.2, 0.5, 1] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    target.scrollIntoView({ behavior, block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <nav className="chapter-rail" aria-label={locale === 'en' ? 'Home chapters' : 'Capítulos de la portada'}>
      <ul className="chapter-rail__list">
        {CHAPTERS.map((chapter) => {
          const label = locale === 'en' ? chapter.en : chapter.es;

          return (
            <li key={chapter.id}>
              <a
                href={`#${chapter.id}`}
                onClick={(event) => handleClick(event, chapter.id)}
                aria-current={activeId === chapter.id ? 'true' : undefined}
                aria-label={label}
                data-label={label}
                className="chapter-rail__button"
              />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
