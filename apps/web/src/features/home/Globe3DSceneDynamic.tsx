'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Location, NarrativeMilestone } from '@curileta/cms';
import type { Locale } from '@curileta/i18n';
import { GlobeHemisphereWest } from '@phosphor-icons/react';

const Globe3DScene = dynamic(
  () => import('@/features/home/Globe3DScene').then((mod) => mod.Globe3DScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[420px] w-full items-center justify-center bg-[var(--landing-canvas)] px-6 py-16" style={{ aspectRatio: '16 / 11' }}>
        <GlobeHemisphereWest size={36} weight="duotone" className="text-[var(--landing-accent)]" aria-hidden="true" />
      </div>
    ),
  }
);

function GlobePlaceholder({ locale }: { locale: Locale }) {
  return (
    <div className="flex min-h-[420px] w-full items-center justify-center bg-[var(--landing-canvas)] px-6 py-16 text-[var(--landing-ink-muted)]" style={{ aspectRatio: '16 / 11' }}>
      <div className="flex flex-col items-center gap-3 text-center">
        <GlobeHemisphereWest size={36} weight="duotone" className="text-[var(--landing-accent)]" aria-hidden="true" />
        <p className="text-sm font-medium tracking-wide">
          {locale === 'en' ? 'Preparing the interactive atlas…' : 'Preparando el atlas interactivo…'}
        </p>
      </div>
    </div>
  );
}

export function Globe3DSceneDynamic(props: {
  locale: Locale;
  locations?: Location[];
  milestones?: NarrativeMilestone[];
}) {
  const [shouldMount, setShouldMount] = useState(false);
  const holderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setShouldMount(true);
        observer.disconnect();
      },
      { rootMargin: '600px 0px' }
    );

    observer.observe(holder);
    return () => observer.disconnect();
  }, []);

  return (
    <div id="mundo-3d" ref={holderRef} className="w-full" style={{ minHeight: shouldMount ? undefined : 420 }}>
      {shouldMount ? <Globe3DScene {...props} /> : <GlobePlaceholder locale={props.locale} />}
    </div>
  );
}
