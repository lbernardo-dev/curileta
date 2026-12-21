'use client';

import React, { useEffect, useRef } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'section' | 'header' | 'article' | 'li';
}

/**
 * Progressive reveal. The hidden state only applies once JavaScript is running
 * (the root layout adds the `js` class), so content stays visible without JS.
 */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const revealNow = () => {
      element.classList.add('is-visible');
    };

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      revealNow();
      return;
    }

    // If the element is already in or above the viewport (e.g. deep-link or tall mobile sections), reveal immediately
    const rect = element.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96) {
      revealNow();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // Reveal as soon as any pixel enters or has already scrolled past the viewport
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight * 0.96) {
          revealNow();
          observer.disconnect();
        }
      },
      // Trigger slightly before entering viewport so fast scrolling never shows blank sections
      { rootMargin: '0px 0px 12% 0px', threshold: 0 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      className={`reveal ${className}`}
      style={{ ['--reveal-delay' as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
