'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { Compass, Sparkle } from '@phosphor-icons/react';

interface TaglineRevealSectionProps {
  locale: Locale;
}

export function TaglineRevealSection({ locale }: TaglineRevealSectionProps) {
  const isEn = locale === 'en';
  const sectionRef = useRef<HTMLElement>(null);
  const [revealedCount, setRevealedCount] = useState<number>(0);

  const allWords = React.useMemo(() => {
    const textLines = isEn
      ? ['The world cannot fit inside a single tree.', 'Every journey sparks a question and every friend leaves a trail.']
      : ['El mundo no cabe en un solo árbol.', 'Cada viaje enciende una pregunta y cada amigo deja una huella.'];

    return textLines.flatMap((line) => {
      const words = line.split(' ');
      return words.map((word, wordIndex) => ({
        word,
        isLastOfLine: wordIndex === words.length - 1,
      }));
    });
  }, [isEn]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const reducedFrame = window.requestAnimationFrame(() => setRevealedCount(allWords.length));
      return () => window.cancelAnimationFrame(reducedFrame);
    }

    let rafId: number | null = null;
    let listening = false;

    const updateReveal = () => {
      const rect = section.getBoundingClientRect();
      const windowHeight = window.innerHeight || 800;
      const startTrigger = windowHeight * 0.85;
      const endTrigger = windowHeight * 0.25;
      const progress = Math.min(1, Math.max(0, (startTrigger - rect.top) / (startTrigger - endTrigger)));
      const targetCount = Math.round(progress * allWords.length);
      setRevealedCount((previous) => (previous === targetCount ? previous : targetCount));
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        updateReveal();
        rafId = null;
      });
    };

    const startListening = () => {
      if (listening) return;
      listening = true;
      updateReveal();
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('resize', handleScroll, { passive: true });
    };

    const stopListening = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          startListening();
        } else {
          stopListening();
          if (entry.boundingClientRect.top > 0) setRevealedCount(0);
        }
      },
      { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      stopListening();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [allWords.length]);

  return (
    <section
      id="filosofia-curileta"
      ref={sectionRef}
      aria-label={isEn ? 'Core philosophy' : 'Filosofía central'}
      className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-24 sm:px-8 sm:py-28 lg:px-12"
    >
      <div aria-hidden="true" className="landing-ambient left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2" />
      <div className="relative z-10 mx-auto max-w-[680px] text-center">
        <div className="landing-eyebrow">
          <Sparkle size={14} weight="fill" className="text-[var(--landing-accent)]" aria-hidden="true" />
          <span>{isEn ? 'The spirit of exploration' : 'El espíritu de la exploración'}</span>
        </div>

        <p
          className="mt-8 font-display text-3xl font-semibold leading-[1.2] tracking-tight sm:text-4xl lg:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          {allWords.map(({ word, isLastOfLine }, index) => {
            const isRevealed = index < revealedCount;
            return (
              <React.Fragment key={`${word}-${index}`}>
                <span
                  className={`tagline-word ${isRevealed ? 'is-lit' : ''}`}
                >
                  {word}
                </span>
                {isLastOfLine ? <span className="block h-2 sm:h-3" aria-hidden="true" /> : ' '}
              </React.Fragment>
            );
          })}
        </p>

        <div className="mt-8 flex items-center justify-center gap-3 text-sm font-medium text-[var(--landing-ink-muted)]">
          <Compass size={18} weight="duotone" className="text-[var(--landing-accent)]" aria-hidden="true" />
          <span>{isEn ? 'Curileta & Pompón' : 'Curileta y Pompón'}</span>
        </div>
      </div>
    </section>
  );
}
