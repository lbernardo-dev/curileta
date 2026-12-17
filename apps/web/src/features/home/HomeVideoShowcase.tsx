'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import type { Locale } from '@curileta/i18n';
import type { SiteSettings, Video } from '@curileta/cms';
import { YouTubeTrackedPlayer } from '@/components/YouTubeTrackedPlayer';
import {
  ArrowRight,
  ArrowSquareOut,
  Clock,
  Play,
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

  const displayVideos = filteredVideos.slice(0, 4);

  const channelUrl = settings?.youtubeChannelUrl?.startsWith('https://')
    ? settings.youtubeChannelUrl
    : 'https://www.youtube.com/@AventurasdeCurileta';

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

  if (!realVideos.length) {
    return null;
  }

  return (
    <section
      id="videos-destacados"
      aria-labelledby="home-videos-title"
      className="relative bg-[#FAF5E9] px-5 py-16 text-[#182920] sm:px-8 sm:py-20 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2">
              <h2
                id="home-videos-title"
                className="font-display text-3xl font-semibold tracking-tight text-[#182920] sm:text-4xl"
              >
                {(isEn ? sectionConfig?.titleEn : sectionConfig?.titleEs)
                  || (isEn ? 'Adventures on YouTube' : 'Aventuras en YouTube')}
              </h2>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm">
                <YoutubeLogo size={18} weight="fill" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 max-w-xl text-sm text-[#4A5B50] sm:text-base">
              {isEn
                ? 'Animated episodes, music, and short world stories ready to watch with the family.'
                : 'Capítulos animados, canciones y aventuras cortas por el mundo para ver en familia.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={sectionConfig?.ctaHref || `/${locale}/videos`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D8D0BE] bg-white px-4 py-2 text-xs font-semibold text-[#182920] shadow-sm transition hover:bg-[#F3ECE0]"
            >
              <span>{(isEn ? sectionConfig?.ctaLabelEn : sectionConfig?.ctaLabelEs) || (isEn ? 'All videos' : 'Ver todos')}</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
            <a
              href={channelUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-500"
            >
              <YoutubeLogo size={15} weight="fill" aria-hidden="true" />
              <span>{isEn ? 'YouTube Channel' : 'Canal YouTube'}</span>
            </a>
          </div>
        </div>

        {/* Category Tabs matching Proposal 2 */}
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={isEn ? 'Filter videos' : 'Filtrar vídeos'}>
          {(
            [
              { id: 'all', label: isEn ? 'All' : 'Todos' },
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
              className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 active:scale-[0.98] ${
                activeFilter === tab.id
                  ? '!bg-[#5BB342] !text-white shadow-md shadow-[#5BB342]/25'
                  : '!border !border-[#DFD7C5] !bg-white !text-[#2A3B31] hover:!bg-[#F2ECE0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 4-Card Video Row matching Proposal 2 */}
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displayVideos.map((video) => {
            const title = localized(video.title, locale);
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveModalVideo(video)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white p-2.5 text-left shadow-[0_10px_28px_rgba(24,41,32,0.06)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(24,41,32,0.12)]"
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
                  <Image
                    src={resolveHighQualityThumbnail(video)}
                    alt={title}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/15 transition-colors group-hover:bg-black/5" />
                  <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5A623] text-white shadow-lg transition-transform duration-500 group-hover:scale-110">
                    <Play size={20} weight="fill" className="ml-0.5" aria-hidden="true" />
                  </span>
                  {video.duration ? (
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                      <Clock size={11} aria-hidden="true" />
                      {video.duration}
                    </span>
                  ) : null}
                </div>

                <div className="px-1.5 pb-1 pt-3">
                  <h3 className="line-clamp-2 font-display text-sm font-semibold text-[#182920] group-hover:text-[#2D6E2E]">
                    {title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Video Modal Player */}
      {activeModalVideo && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={localized(activeModalVideo.title, locale)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-6"
          onClick={() => setActiveModalVideo(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-white">
              <p className="truncate font-display text-sm font-semibold sm:text-base">
                {localized(activeModalVideo.title, locale)}
              </p>
              <button
                ref={dialogCloseButtonRef}
                type="button"
                onClick={() => setActiveModalVideo(null)}
                aria-label={isEn ? 'Close video' : 'Cerrar vídeo'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <YouTubeTrackedPlayer
                videoId={activeModalVideo.youtubeId!}
                videoSlug={activeModalVideo.slug}
                title={localized(activeModalVideo.title, locale)}
                thumbnail={resolveHighQualityThumbnail(activeModalVideo)}
                youtubeUrl={`https://www.youtube.com/watch?v=${activeModalVideo.youtubeId}`}
                locale={locale}
              />
            </div>
            <div className="flex items-center justify-between px-5 py-3 text-xs text-white/75">
              <span>@AventurasdeCurileta</span>
              <a
                href={`https://www.youtube.com/watch?v=${activeModalVideo.youtubeId}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-amber-200"
              >
                <span>{isEn ? 'Open on YouTube' : 'Abrir en YouTube'}</span>
                <ArrowSquareOut size={14} />
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
