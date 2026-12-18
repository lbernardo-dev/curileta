'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import type { Locale } from '@curileta/i18n';
import type { SiteSettings, Video } from '@curileta/cms';
import { SectionEmblem } from '@/components/SectionEmblem';
import { YouTubeTrackedPlayer } from '@/components/YouTubeTrackedPlayer';
import {
  ArrowRight,
  ArrowSquareOut,
  Clock,
  DeviceMobile,
  FilmStrip,
  MusicNotes,
  Play,
  Sparkle,
  X,
  YoutubeLogo,
} from '@phosphor-icons/react';

interface HomeVideoShowcaseProps {
  locale: Locale;
  videos?: Video[];
  settings?: SiteSettings;
  sectionConfig?: {
    titleEs?: string;
    titleEn?: string;
    ctaLabelEs?: string;
    ctaLabelEn?: string;
    ctaHref?: string;
  };
}

const localized = (value: { es: string; en?: string } | string | undefined, locale: Locale) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] || value.es || '';
};

export const resolveHighQualityThumbnail = (video: Video | null | undefined): string => {
  if (!video) return '/images/hero/curileta-world-expedition-clean-v1.jpg';
  const meta = (video as unknown as { youtubeMetadata?: { thumbnailUrls?: Record<string, string> } })?.youtubeMetadata?.thumbnailUrls;
  if (meta?.maxres && !meta.maxres.includes('hqdefault')) return meta.maxres;
  if (meta?.standard && !meta.standard.includes('hqdefault')) return meta.standard;
  if (meta?.high && !meta.high.includes('hqdefault')) return meta.high;
  if (video.youtubeId && /^[A-Za-z0-9_-]{11}$/.test(video.youtubeId)) {
    return `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeId)}/maxresdefault.jpg`;
  }
  if (video.thumbnail && video.thumbnail.includes('i.ytimg.com') && video.thumbnail.includes('/hqdefault.jpg')) {
    return video.thumbnail.replace('/hqdefault.jpg', '/maxresdefault.jpg');
  }
  return video.thumbnail || '/images/hero/curileta-world-expedition-clean-v1.jpg';
};

export const HomeVideoShowcase: React.FC<HomeVideoShowcaseProps> = ({
  locale,
  videos = [],
  settings,
  sectionConfig,
}) => {
  const isEn = locale === 'en';
  const [activeModalVideo, setActiveModalVideo] = useState<Video | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'episode' | 'short' | 'song'>('all');
  const dialogCloseButtonRef = useRef<HTMLButtonElement>(null);

  const realVideos = useMemo(() => {
    const valid = (videos || []).filter(
      (v) => v.youtubeId && v.youtubeId.trim() !== '' && v.youtubeId !== 'dQw4w9WgXcQ'
    );
    return valid.slice().sort((a, b) => {
      const aFeatured = Boolean((a as unknown as { featured?: boolean }).featured);
      const bFeatured = Boolean((b as unknown as { featured?: boolean }).featured);
      if (aFeatured !== bFeatured) return aFeatured ? -1 : 1;

      const aMeta = (a as unknown as { youtubeMetadata?: { publishedAt?: string }; publishedAt?: string });
      const bMeta = (b as unknown as { youtubeMetadata?: { publishedAt?: string }; publishedAt?: string });
      const aDate = Date.parse(aMeta.youtubeMetadata?.publishedAt || aMeta.publishedAt || '') || 0;
      const bDate = Date.parse(bMeta.youtubeMetadata?.publishedAt || bMeta.publishedAt || '') || 0;
      if (aDate !== bDate) return bDate - aDate;

      const aOrder = (a as unknown as { sortOrder?: number; order?: number }).sortOrder
        ?? (a as unknown as { order?: number }).order
        ?? 9999;
      const bOrder = (b as unknown as { sortOrder?: number; order?: number }).sortOrder
        ?? (b as unknown as { order?: number }).order
        ?? 9999;
      return aOrder - bOrder;
    });
  }, [videos]);

  const filteredVideos = useMemo(() => {
    if (activeFilter === 'all') return realVideos;
    return realVideos.filter((v) => v.type === activeFilter);
  }, [realVideos, activeFilter]);

  const latestEpisode = useMemo(() => {
    return filteredVideos.find((v) => v.type === 'episode') || filteredVideos[0] || realVideos[0] || null;
  }, [filteredVideos, realVideos]);

  const featuredShort = useMemo(() => {
    return filteredVideos.find((v) => v.type === 'short' && v.id !== latestEpisode?.id)
      || realVideos.find((v) => v.type === 'short' && v.id !== latestEpisode?.id)
      || null;
  }, [filteredVideos, realVideos, latestEpisode]);

  const secondaryVideo = useMemo(() => {
    return filteredVideos.find((v) => v.id !== latestEpisode?.id && v.id !== featuredShort?.id)
      || realVideos.find((v) => v.id !== latestEpisode?.id && v.id !== featuredShort?.id)
      || null;
  }, [filteredVideos, realVideos, latestEpisode, featuredShort]);

  const extraRecentVideos = useMemo(() => {
    const usedIds = new Set([latestEpisode?.id, featuredShort?.id, secondaryVideo?.id].filter(Boolean));
    return filteredVideos.filter((v) => !usedIds.has(v.id)).slice(0, 3);
  }, [filteredVideos, latestEpisode, featuredShort, secondaryVideo]);

  const channelUrl = settings?.youtubeChannelUrl?.startsWith('https://')
    ? settings.youtubeChannelUrl
    : 'https://www.youtube.com/@AventurasdeCurileta';
  const subscribeUrl = `${channelUrl}${channelUrl.includes('?') ? '&' : '?'}sub_confirmation=1`;

  useEffect(() => {
    if (!activeModalVideo) return;
    dialogCloseButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveModalVideo(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeModalVideo]);

  if (!latestEpisode) {
    return null;
  }

  const latestTitle = localized(latestEpisode.title, locale);
  const latestDesc = localized(latestEpisode.description, locale);

  return (
    <section
      id="videos-destacados"
      aria-labelledby="home-videos-title"
      className="landing-section relative overflow-hidden border-t border-white/10 px-5 py-24 text-[var(--landing-ink)] sm:px-8 sm:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <SectionEmblem
          icon={YoutubeLogo}
          tone="rose"
          label={isEn ? 'Official YouTube Channel' : 'Canal oficial en YouTube'}
        />

        <div className="grid items-end gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-red-400">
              <Sparkle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>{isEn ? 'Stories in motion' : 'Historias en movimiento'}</span>
            </p>
            <h2
              id="home-videos-title"
              className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-white sm:text-5xl"
            >
              {(isEn ? sectionConfig?.titleEn : sectionConfig?.titleEs)
                || (isEn ? 'Curileta’s latest adventures on screen.' : 'Las aventuras de Curileta en pantalla.')}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--landing-ink-muted)]">
              {isEn
                ? 'Join Curileta and Pompón through animated episodes, real destinations, songs and short videos made for curious families.'
                : 'Acompaña a Curileta y Pompón por episodios animados, destinos reales, canciones y vídeos cortos para disfrutar en familia.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={sectionConfig?.ctaHref || `/${locale}/videos`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/20 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-red-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <span>{(isEn ? sectionConfig?.ctaLabelEn : sectionConfig?.ctaLabelEs) || (isEn ? 'Explore all videos' : 'Ver todos los vídeos')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={subscribeUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-emerald-700/60 bg-emerald-950/60 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-900/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <YoutubeLogo className="h-4 w-4 text-red-500" aria-hidden="true" />
              <span>{isEn ? 'Subscribe' : 'Suscribirme'}</span>
            </a>
          </div>
        </div>

        {/* Dynamic Category Filter Pills */}
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={isEn ? 'Filter videos' : 'Filtrar vídeos'}>
          {(
            [
              { id: 'all', label: isEn ? 'All & Featured' : 'Todos y destacados' },
              { id: 'episode', label: isEn ? 'Episodes' : 'Episodios' },
              { id: 'short', label: 'Shorts' },
              { id: 'song', label: isEn ? 'Songs' : 'Canciones' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] ${
                activeFilter === tab.id
                  ? '!bg-white !text-slate-950 shadow-lg'
                  : '!border !border-white/20 !bg-white/10 !text-white hover:!bg-white/20'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Showcase Grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Main Premiere Hero Card (col-span 7 or 8) */}
          <div className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[var(--landing-surface)] shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-[var(--landing-accent)]/40 lg:col-span-7 xl:col-span-8">
            <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
              <Image
                src={resolveHighQualityThumbnail(latestEpisode)}
                alt={latestTitle}
                fill
                sizes="(max-width: 1024px) 100vw, 65vw"
                className="object-cover opacity-90 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 dark:opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-transparent" />

              <div className="absolute left-4 top-4 flex items-center gap-2 sm:left-6 sm:top-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1 text-xs font-bold text-white shadow-md shadow-red-600/40">
                  <FilmStrip className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Latest Premiere' : 'Nuevo Estreno'}</span>
                </span>
                {latestEpisode.episodeNumber && (
                  <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
                    {isEn ? `Episode ${latestEpisode.episodeNumber}` : `Capítulo ${latestEpisode.episodeNumber}`}
                  </span>
                )}
              </div>

              {latestEpisode.duration && (
                <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-lg bg-black/80 px-2.5 py-1 text-xs font-mono font-bold text-white backdrop-blur-md sm:bottom-6 sm:right-6">
                  <Clock className="h-3 w-3 text-amber-400" aria-hidden="true" />
                  <span>{latestEpisode.duration}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveModalVideo(latestEpisode)}
                aria-label={isEn ? `Watch video: ${latestTitle}` : `Ver vídeo: ${latestTitle}`}
                className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-2xl shadow-red-600/60 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-110 hover:bg-red-500 active:scale-95 sm:h-20 sm:w-20"
              >
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                <h3 className="text-balance font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {latestTitle}
                </h3>
                {latestDesc && (
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[var(--landing-ink-muted)] sm:text-base">
                    {latestDesc}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-emerald-900/40 pt-5">
                <button
                  type="button"
                  onClick={() => setActiveModalVideo(latestEpisode)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-amber-300 transition-colors hover:text-amber-200"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{isEn ? 'Watch episode now' : 'Ver capítulo ahora'}</span>
                </button>

                <a
                  href={`https://www.youtube.com/watch?v=${latestEpisode.youtubeId}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  <span>{isEn ? 'Open in YouTube' : 'Abrir en YouTube'}</span>
                  <ArrowSquareOut className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Quick Access Sidebar Cards (col-span 5 or 4) */}
          <div className="flex flex-col gap-6 lg:col-span-5 xl:col-span-4">
            {/* Short preview card */}
            {featuredShort && (
              <div
                onClick={() => setActiveModalVideo(featuredShort)}
                className="group relative flex cursor-pointer gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[var(--landing-surface)] p-4 shadow-md transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-[var(--landing-accent)]/40 hover:shadow-xl"
              >
                <div className="relative aspect-[9/16] h-32 shrink-0 overflow-hidden rounded-xl bg-slate-950 sm:h-36">
                  <Image
                    src={resolveHighQualityThumbnail(featuredShort)}
                    alt={localized(featuredShort.title, locale)}
                    fill
                    sizes="120px"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <div className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-red-600/95 text-white shadow-lg ring-2 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-950/60 px-2.5 py-0.5 text-xs font-bold text-rose-300">
                      <DeviceMobile className="h-3 w-3" aria-hidden="true" />
                      <span>{isEn ? 'YouTube Short' : 'Corto animado'}</span>
                    </span>
                    <h4 className="mt-2 line-clamp-2 font-display text-base font-bold text-white transition-colors group-hover:text-amber-300">
                      {localized(featuredShort.title, locale)}
                    </h4>
                  </div>
                  <p className="text-xs font-semibold text-amber-300">
                    {isEn ? 'Watch in 60s' : 'Ver en 60 segundos'} →
                  </p>
                </div>
              </div>
            )}

            {/* Secondary video / song card */}
            {secondaryVideo && (
              <div
                onClick={() => setActiveModalVideo(secondaryVideo)}
                className="group relative flex cursor-pointer gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[var(--landing-surface)] p-4 shadow-md transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-[var(--landing-accent)]/40 hover:shadow-xl"
              >
                <div className="relative aspect-video h-24 shrink-0 overflow-hidden rounded-xl bg-slate-950 sm:h-28">
                  <Image
                    src={resolveHighQualityThumbnail(secondaryVideo)}
                    alt={localized(secondaryVideo.title, locale)}
                    fill
                    sizes="160px"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <div className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-red-600/95 text-white shadow-lg ring-2 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                      {secondaryVideo.type === 'song' ? <MusicNotes className="h-3 w-3" aria-hidden="true" /> : <FilmStrip className="h-3 w-3" aria-hidden="true" />}
                      <span>{secondaryVideo.type === 'song' ? (isEn ? 'Song' : 'Canción') : (isEn ? 'Episode' : 'Episodio')}</span>
                    </span>
                    <h4 className="mt-2 line-clamp-2 font-display text-base font-bold text-white transition-colors group-hover:text-amber-300">
                      {localized(secondaryVideo.title, locale)}
                    </h4>
                  </div>
                  {secondaryVideo.duration && (
                    <span className="text-xs font-mono font-medium text-slate-400">
                      {secondaryVideo.duration}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Features summary box */}
            <div className="rounded-2xl border border-white/10 bg-[var(--landing-surface-soft)] p-5 shadow-sm">
              <h5 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {isEn ? 'What you will find in our channel' : 'Qué encontrarás en el canal'}
              </h5>
              <ul className="mt-3 space-y-2 text-xs font-medium text-slate-200">
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-900/70 text-amber-300">✓</span>
                  <span>{isEn ? 'Animated weekly episodes' : 'Capítulos animados semanales'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-900/70 text-amber-300">✓</span>
                  <span>{isEn ? 'Real world destinations and curious facts' : 'Destinos del mundo real y datos curiosos'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-900/70 text-amber-300">✓</span>
                  <span>{isEn ? 'Original songs and illustrated learning' : 'Canciones originales y aprendizaje ilustrado'}</span>
                </li>
              </ul>

              <div className="mt-4 border-t border-emerald-900/40 pt-3">
                <Link
                  href={`/${locale}/videos`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 transition-colors hover:text-amber-200"
                >
                  <span>{isEn ? 'View all videos & songs' : 'Ver catálogo completo de vídeos'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {extraRecentVideos.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {extraRecentVideos.map((video) => {
              const title = localized(video.title, locale);
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setActiveModalVideo(video)}
                  className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[var(--landing-surface)] p-3 text-left transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-[var(--landing-accent)]/40"
                >
                  <div className="relative aspect-video h-20 shrink-0 overflow-hidden rounded-xl bg-slate-950">
                    <Image
                      src={resolveHighQualityThumbnail(video)}
                      alt={title}
                      fill
                      sizes="160px"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-red-600/95 text-white shadow-md ring-2 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                      <Play className="ml-0.5 h-3 w-3 fill-current" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-display text-sm font-semibold text-white group-hover:text-amber-300">
                      {title}
                    </p>
                    {video.duration ? (
                      <span className="mt-1 block font-mono text-xs text-slate-400">{video.duration}</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Video Modal Player */}
      {activeModalVideo && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={localized(activeModalVideo.title, locale)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-700 bg-[#181818] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#313131] px-6 py-4">
              <h3 className="truncate font-display text-lg font-bold text-white">
                {localized(activeModalVideo.title, locale)}
              </h3>
              <button
                ref={dialogCloseButtonRef}
                type="button"
                onClick={() => setActiveModalVideo(null)}
                aria-label={isEn ? 'Close video' : 'Cerrar vídeo'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#272727] text-white transition hover:bg-[#313131] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                <YouTubeTrackedPlayer
                  videoId={activeModalVideo.youtubeId}
                  videoSlug={activeModalVideo.slug}
                  title={localized(activeModalVideo.title, locale)}
                  thumbnail={resolveHighQualityThumbnail(activeModalVideo)}
                  youtubeUrl={`https://www.youtube.com/watch?v=${activeModalVideo.youtubeId}`}
                  locale={locale}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--landing-ink-muted)]">
                <p className="max-w-xl text-pretty line-clamp-2">
                  {localized(activeModalVideo.description, locale)}
                </p>
                <a
                  href={`https://www.youtube.com/watch?v=${activeModalVideo.youtubeId}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 font-bold text-red-400 hover:text-red-300"
                >
                  <ArrowSquareOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? 'Open in YouTube' : 'Ver en YouTube'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
};
