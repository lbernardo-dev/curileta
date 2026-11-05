'use client';

import { useEffect } from 'react';
import { analytics } from '@curileta/analytics';

const DEPTHS = [25, 50, 75, 90] as const;

export function ScrollDepthTracker() {
  useEffect(() => {
    const reached = new Set<number>();
    let frame = 0;

    const measure = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const depth = Math.min(100, Math.round((window.scrollY / scrollable) * 100));

      for (const threshold of DEPTHS) {
        if (depth >= threshold && !reached.has(threshold)) {
          reached.add(threshold);
          analytics.track({ name: 'scroll_depth', properties: { depth: threshold } });
        }
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
