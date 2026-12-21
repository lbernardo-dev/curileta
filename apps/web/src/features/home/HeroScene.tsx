'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import type { SeasonalEvent, SiteSettings } from '@curileta/cms';
import { ArrowDown, ArrowRight, GameController, MapPin, Pause, Play, Sparkle } from '@phosphor-icons/react';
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
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [baseVideoIndex, setBaseVideoIndex] = useState<number | null>(null);
  const [canPlayVideo, setCanPlayVideo] = useState(false);

  useEffect(() => {
    const evaluatePlaybackEligibility = () => {
      const isSaveData = Boolean((navigator as unknown as { connection?: { saveData?: boolean } })?.connection?.saveData);
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setCanPlayVideo(!isSaveData && !prefersReducedMotion);
    };

    evaluatePlaybackEligibility();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', evaluatePlaybackEligibility);
    window.addEventListener('resize', evaluatePlaybackEligibility);
    return () => {
      motionQuery.removeEventListener('change', evaluatePlaybackEligibility);
      window.removeEventListener('resize', evaluatePlaybackEligibility);
    };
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

  const attemptResume = () => {
    const video = videoRef.current;
    if (!video || userPausedRef.current) return;
    video.muted = true;
    video.defaultMuted = true;
    if (video.paused) {
      void video.play().then(() => {
        setIsPlaying(true);
      }).catch(() => undefined);
    }
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      userPausedRef.current = true;
      video.pause();
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      video.muted = true;
      video.defaultMuted = true;
      void video.play().then(() => {
        setIsPlaying(true);
      }).catch(() => undefined);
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
    if (!isVideoActive || !heroVideo) return;

    const resumeIfAllowed = () => {
      const video = videoRef.current;
      if (!video || userPausedRef.current || document.visibilityState === 'hidden') return;
      video.muted = true;
      video.defaultMuted = true;
      if (video.paused) {
        void video.play().then(() => {
          setIsPlaying(true);
        }).catch(() => undefined);
      }
    };

    resumeIfAllowed();
    const section = sectionRef.current;
    const observer = section && 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            resumeIfAllowed();
          }
        }, { threshold: 0.15 })
      : null;

    if (section && observer) observer.observe(section);

    document.addEventListener('visibilitychange', resumeIfAllowed);
    window.addEventListener('focus', resumeIfAllowed);
    window.addEventListener('pageshow', resumeIfAllowed);
    window.addEventListener('touchstart', resumeIfAllowed, { passive: true, once: true });

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', resumeIfAllowed);
      window.removeEventListener('focus', resumeIfAllowed);
      window.removeEventListener('pageshow', resumeIfAllowed);
      window.removeEventListener('touchstart', resumeIfAllowed);
    };
  }, [isVideoActive, heroVideo]);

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
      className="relative isolate flex min-h-screen overflow-hidden bg-[#07110e] text-white"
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
            disablePictureInPicture
            preload="auto"
            poster={heroPoster}
            onCanPlay={attemptResume}
            onPlay={() => setIsPlaying(true)}
            onPause={() => {
              if (userPausedRef.current) {
                setIsPlaying(false);
                return;
              }
              if (document.visibilityState === 'visible') {
                window.setTimeout(attemptResume, 180);
              }
            }}
            onEnded={() => {
              const video = videoRef.current;
              if (!video || userPausedRef.current) return;
              video.currentTime = 0;
              attemptResume();
            }}
            className="absolute inset-0 h-full w-full object-cover object-[72%_center] motion-reduce:hidden sm:object-center"
          >
            {heroVideo.webmUrl && <source src={heroVideo.webmUrl} type="video/webm" />}
            <source src={heroVideo.url} type={heroVideo.url.split('?')[0].toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4'} />
          </video>
        )}

        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,17,14,0.82)_0%,rgba(7,17,14,0.62)_40%,rgba(7,17,14,0.20)_70%,rgba(7,17,14,0.08)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,17,14,0.42)_0%,rgba(7,17,14,0.08)_26%,rgba(7,17,14,0.12)_68%,rgba(7,17,14,0.62)_100%)]" />
        <div className="landing-grain" />
      </div>

      <div
        className="relative z-10 mx-auto flex w-full max-w-7xl items-center px-5 pb-24 pt-36 sm:px-8 sm:pb-28 sm:pt-44 lg:px-12"
        style={{
          transform: 'translate3d(0, calc(var(--hero-progress) * -28px), 0)',
          opacity: 'calc(1 - var(--hero-progress) * 0.55)',
        }}
      >
        <div className="w-full max-w-[740px]">
          <div className="hero-stagger-1 mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#07110e]/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md">
            <Sparkle size={14} weight="fill" className="text-[var(--landing-accent)]" aria-hidden="true" />
            <span>{isEn ? 'Original Spanish animated series' : 'Serie animada original española'}</span>
          </div>

          <h1
            id="hero-title"
            className="hero-stagger-2 hero-copy-shadow max-w-[680px] bg-gradient-to-r from-white via-white to-[#d7e0db] bg-clip-text font-display text-4xl font-semibold leading-[1.04] tracking-[-0.04em] text-transparent sm:text-6xl lg:text-7xl"
            style={{ textWrap: 'balance' }}
          >
            {isEn ? 'The world fits inside one adventure.' : 'El mundo cabe en una aventura.'}
          </h1>

          <p className="hero-stagger-3 hero-copy-shadow mt-5 max-w-[680px] text-base leading-7 text-white/95 sm:mt-6 sm:text-lg sm:leading-8" style={{ textWrap: 'pretty' }}>
            {tagline || (isEn
              ? 'Stories, songs, twelve no-registration games and free printables that turn geography, cultures and friendship into a family expedition for ages 3 to 9.'
              : 'Cuentos, canciones, doce juegos sin registro e imprimibles gratuitos que convierten la geografía, las culturas y la amistad en una expedición familiar para edades de 3 a 9 años.')}
          </p>

          <div className="hero-stagger-4 mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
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
              href={`/${locale}/juegos`}
              onClick={() => analytics.track({ name: 'hero_cta_click', properties: { target: 'games' } })}
              className="inline-flex min-h-12 w-fit max-w-full items-center justify-center gap-2 rounded-full border border-white/40 bg-[#07110e]/65 px-6 py-3 text-base font-semibold text-white shadow-[0_12px_32px_rgba(0,0,0,0.3)] backdrop-blur-md transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-white/60 hover:bg-[#07110e]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07110e] active:scale-[0.98]"
            >
              <GameController size={18} weight="duotone" aria-hidden="true" />
              <span>{isEn ? 'Play free games' : 'Jugar gratis'}</span>
            </Link>
          </div>

          <div className="mt-8 inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/15 bg-[#07110e]/60 px-4 py-2.5 text-sm font-medium text-white/90 backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <MapPin size={16} weight="fill" className="text-[var(--landing-accent)]" aria-hidden="true" />
              {isEn ? 'Route starts in' : 'Inicio:'}
              <strong className="font-semibold text-white">{landmarkTitle}</strong>
            </span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-white/30 sm:block" />
            <span className="whitespace-nowrap">{isEn ? 'Ages 3 to 9' : '3 a 9 años'}</span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-white/30 sm:block" />
            <span className="whitespace-nowrap">{isEn ? '12 games · no signup' : '12 juegos · sin registro'}</span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-white/30 sm:block" />
            <span className="whitespace-nowrap">
              {isEn
                ? `${publishedBooksCount} published book${publishedBooksCount === 1 ? '' : 's'}`
                : `${publishedBooksCount} ${publishedBooksCount === 1 ? 'libro publicado' : 'libros publicados'}`}
            </span>
          </div>
        </div>
      </div>

      <a
        href="#filosofia-curileta"
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-xs font-medium text-white/75 backdrop-blur-md transition-colors duration-300 hover:bg-black/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)] lg:inline-flex"
      >
        <span>{isEn ? 'Scroll to explore' : 'Desliza para explorar'}</span>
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
