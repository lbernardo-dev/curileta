'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import type { SeasonalEvent, SiteSettings } from '@curileta/cms';
import { ArrowDown, ArrowRight, Compass, MapPin, Pause, Play, Sparkle } from '@phosphor-icons/react';
import { analytics } from '@curileta/analytics';
import { useSeasonalTheme } from '@/providers/SeasonalThemeProvider';
import routeData from './heroRoute.json';
import {
  HERO_BASE_VIDEOS,
  HERO_BASE_VIDEO_INDEX_STORAGE_KEY,
  HERO_EVENT_VIDEOS,
  HERO_VIDEO_ROTATION_INTERVAL_MS,
} from './heroVideos';

interface HeroSceneProps {
  locale: Locale;
  settings?: SiteSettings;
  publishedBooksCount: number;
}

const route = routeData;

export const HeroScene: React.FC<HeroSceneProps> = ({ locale, settings, publishedBooksCount }) => {
  const { activeEvent, isReady: seasonalThemeReady, isSeasonalActive, themeKey } = useSeasonalTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [baseVideoIndex, setBaseVideoIndex] = useState<number | null>(null);
  const [canPlayVideo, setCanPlayVideo] = useState(false);

  useEffect(() => {
    const evaluatePlaybackEligibility = () => {
      const isMobile = window.innerWidth < 768;
      const isSaveData = Boolean((navigator as unknown as { connection?: { saveData?: boolean } })?.connection?.saveData);
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setCanPlayVideo(!isMobile && !isSaveData && !prefersReducedMotion);
    };

    evaluatePlaybackEligibility();
    window.addEventListener('resize', evaluatePlaybackEligibility);
    return () => window.removeEventListener('resize', evaluatePlaybackEligibility);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      section.style.setProperty('--hero-progress', progress.toFixed(3));
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const togglePlayback = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      void videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const fallbackEventAsset = themeKey ? HERO_EVENT_VIDEOS[themeKey as SeasonalEvent['themeKey']] : undefined;
  const seasonalVideo = isSeasonalActive && themeKey
    ? activeEvent?.heroVideoUrl
      ? {
          url: activeEvent.heroVideoUrl,
          webmUrl: fallbackEventAsset?.webmUrl,
          poster: fallbackEventAsset?.poster || HERO_BASE_VIDEOS[0].poster,
        }
      : fallbackEventAsset
    : undefined;
  const eventVideo = seasonalThemeReady ? seasonalVideo : undefined;
  const heroVideo = seasonalThemeReady
    ? eventVideo ?? (baseVideoIndex === null ? undefined : HERO_BASE_VIDEOS[baseVideoIndex])
    : undefined;
  const heroPoster = heroVideo?.poster ?? seasonalVideo?.poster ?? HERO_BASE_VIDEOS[0].poster;
  const hasBaseVideoIndex = baseVideoIndex !== null;
  const isVideoActive = Boolean(heroVideo && canPlayVideo);

  useEffect(() => {
    if (!seasonalThemeReady || eventVideo) return;

    const frameId = window.requestAnimationFrame(() => {
      try {
        const storedIndex = sessionStorage.getItem(HERO_BASE_VIDEO_INDEX_STORAGE_KEY);
        const previousIndex = storedIndex === null ? -1 : Number(storedIndex);
        const nextIndex = Number.isInteger(previousIndex) && previousIndex >= 0
          ? (previousIndex + 1) % HERO_BASE_VIDEOS.length
          : 0;

        sessionStorage.setItem(HERO_BASE_VIDEO_INDEX_STORAGE_KEY, String(nextIndex));
        setBaseVideoIndex(nextIndex);
      } catch {
        setBaseVideoIndex(Math.floor(Math.random() * HERO_BASE_VIDEOS.length));
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [eventVideo, seasonalThemeReady]);

  useEffect(() => {
    if (!seasonalThemeReady || eventVideo || baseVideoIndex === null) return;

    try {
      sessionStorage.setItem(HERO_BASE_VIDEO_INDEX_STORAGE_KEY, String(baseVideoIndex));
    } catch {
      // Rotation still works when the browser blocks session storage.
    }
  }, [baseVideoIndex, eventVideo, seasonalThemeReady]);

  useEffect(() => {
    if (!seasonalThemeReady || eventVideo || !hasBaseVideoIndex || HERO_BASE_VIDEOS.length < 2) return;

    const rotationTimer = window.setInterval(() => {
      setBaseVideoIndex((index) => (index === null ? 0 : (index + 1) % HERO_BASE_VIDEOS.length));
    }, HERO_VIDEO_ROTATION_INTERVAL_MS);

    return () => window.clearInterval(rotationTimer);
  }, [eventVideo, hasBaseVideoIndex, seasonalThemeReady]);

  const isEn = locale === 'en';
  const tagline = settings?.heroSubtitle?.[locale] || settings?.heroSubtitle?.es;
  const landmarkTitle = (route[0]?.name[locale] || route[0]?.name.es || '').split(/[—–]/)[0].trim();

  return (
    <section
      id="hero-scene"
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[calc(100svh-4.5rem)] overflow-hidden bg-[#07110e] text-white"
      style={{ ['--hero-progress' as string]: '0' }}
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-[-6%]"
          style={{
            transform: 'translate3d(0, calc(var(--hero-progress) * 42px), 0) scale(calc(1 + var(--hero-progress) * 0.05))',
            willChange: 'transform',
          }}
        >
          <Image
            src={heroPoster}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[72%_center] sm:object-center"
          />
        </div>

        {isVideoActive && heroVideo && (
          <video
            ref={videoRef}
            key={heroVideo.url}
            aria-hidden="true"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster={heroPoster}
            className="absolute inset-0 h-full w-full object-cover object-[72%_center] motion-reduce:hidden sm:object-center"
          >
            {heroVideo.webmUrl && <source src={heroVideo.webmUrl} type="video/webm" />}
            <source src={heroVideo.url} type={heroVideo.url.split('?')[0].toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4'} />
          </video>
        )}

        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,17,14,0.94)_0%,rgba(7,17,14,0.78)_38%,rgba(7,17,14,0.24)_72%,rgba(7,17,14,0.42)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,17,14,0.6)_0%,transparent_28%,transparent_62%,rgba(7,17,14,0.92)_100%)]" />
        <div className="landing-grain" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center px-5 pb-20 pt-28 sm:px-8 sm:pb-24 sm:pt-24 lg:px-12">
        <div className="w-full max-w-[680px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
            <Sparkle size={14} weight="fill" className="text-[var(--landing-accent)]" aria-hidden="true" />
            <span>{isEn ? 'Original Spanish animated series' : 'Serie animada original española'}</span>
          </div>

          <h1
            id="hero-title"
            className="hero-copy-shadow max-w-[680px] bg-gradient-to-r from-white to-[#9B9B9B] bg-clip-text font-display text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-transparent sm:text-6xl lg:text-7xl"
            style={{ textWrap: 'balance' }}
          >
            {isEn ? 'The world fits inside one adventure.' : 'El mundo cabe en una aventura.'}
          </h1>

          <p className="hero-copy-shadow mt-5 max-w-[680px] text-base leading-7 text-white/85 sm:mt-6 sm:text-lg sm:leading-8" style={{ textWrap: 'pretty' }}>
            {tagline || (isEn
              ? 'Curileta is a Spanish animated series and a collection of illustrated books that turn geography, cultures and friendship into a family expedition.'
              : 'Curileta es una serie animada española y una colección de libros ilustrados que convierten la geografía, las culturas y la amistad en una expedición para toda la familia.')}
          </p>

          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Link
              href={`/${locale}/videos`}
              onClick={() => analytics.track({ name: 'hero_cta_click', properties: { target: 'episodes' } })}
              className="inline-flex min-h-12 w-fit max-w-full items-center justify-center gap-2 rounded-full bg-[var(--landing-accent)] px-6 py-3 text-base font-semibold text-[#14231c] shadow-[0_16px_40px_rgba(0,0,0,0.35)] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:bg-[var(--landing-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07110e] active:translate-y-0 active:scale-[0.98]"
            >
              <Play size={18} weight="fill" aria-hidden="true" />
              <span>{isEn ? 'Watch episodes' : 'Ver episodios'}</span>
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/mundo`}
              onClick={() => analytics.track({ name: 'hero_cta_click', properties: { target: 'world' } })}
              className="inline-flex min-h-12 w-fit max-w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-md transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-white/40 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07110e] active:scale-[0.98]"
            >
              <Compass size={18} weight="duotone" aria-hidden="true" />
              <span>{isEn ? 'Explore the world' : 'Explorar el mundo'}</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-white/75">
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} weight="fill" className="text-[var(--landing-accent)]" aria-hidden="true" />
              {isEn ? 'Route starts in' : 'La ruta empieza en'}
              <strong className="font-semibold text-white">{landmarkTitle}</strong>
            </span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-white/25 sm:block" />
            <span>
              {isEn
                ? `${publishedBooksCount} published book${publishedBooksCount === 1 ? '' : 's'}`
                : `${publishedBooksCount} ${publishedBooksCount === 1 ? 'libro publicado' : 'libros publicados'}`}
            </span>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-[18%] right-[7%] z-10 hidden w-64 xl:block" aria-hidden="true">
        <div
          className="preserve-3d rounded-2xl border border-white/20 bg-[#f7f2e7]/95 p-5 text-[#14231c] shadow-[0_30px_70px_rgba(0,0,0,0.45)]"
          style={{ transform: 'rotateY(-16deg) rotateX(6deg) rotateZ(2deg)' }}
        >
          <div className="flex items-center justify-between border-b border-[#d9cfb8] pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">{isEn ? 'Book route' : 'Ruta del libro'}</span>
            <Compass size={18} weight="duotone" className="text-[#9a6b1f]" />
          </div>
          <p className="mt-4 font-display text-xl font-semibold leading-tight">
            {isEn ? 'Forest, five continents, home again.' : 'Bosque, cinco continentes y vuelta a casa.'}
          </p>
          <p className="mt-2 text-sm leading-6 text-[#4b5b52]">
            {isEn ? 'The same expedition continues on the 3D atlas.' : 'La misma expedición continúa en el atlas 3D.'}
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#efe6d3] px-3 py-2 text-xs font-semibold text-[#5c4a2a]">
            <ArrowDown size={14} weight="bold" />
            {isEn ? 'Scroll to follow the route' : 'Desliza para seguir la ruta'}
          </div>
        </div>
      </div>

      <a
        href="#prueba-expedicion"
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-xs font-medium text-white/75 backdrop-blur-md transition-colors duration-300 hover:bg-black/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] lg:inline-flex"
      >
        <span>{isEn ? 'Scroll to begin' : 'Desliza para empezar'}</span>
        <ArrowDown size={14} weight="bold" aria-hidden="true" />
      </a>

      {isVideoActive && heroVideo && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? (isEn ? 'Pause background video' : 'Pausar vídeo de fondo') : isEn ? 'Play background video' : 'Reproducir vídeo de fondo'}
          aria-pressed={!isPlaying}
          className="absolute bottom-6 right-6 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition-colors duration-300 hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)]"
        >
          {isPlaying ? <Pause size={14} weight="fill" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
          <span className="hidden sm:inline">{isPlaying ? (isEn ? 'Pause' : 'Pausar') : isEn ? 'Play' : 'Reproducir'}</span>
        </button>
      )}
    </section>
  );
};
