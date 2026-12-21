'use client';

import { useState } from 'react';
import type { SeasonalEvent } from '@curileta/cms';
import type { Locale } from '@curileta/i18n';
import { ContentImage } from '@/components/ContentImage';
import { CharacterMaskDownloads } from './CharacterMaskDownloads';
import type { CharacterMask } from '@/lib/character-masks.server';
import type { EventPrintable } from '@/lib/event-printables.server';
import { EventPrintableDownloads } from './EventPrintableDownloads';
import {
  ArrowDown,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Share2,
  Sparkles,
} from 'lucide-react';

function resolveSeasonalHeroImage(event: SeasonalEvent) {
  if (event.themeKey === 'christmas' && (!event.bannerImage || event.bannerImage.endsWith('/themes/christmas.svg'))) {
    return '/images/events/christmas/curileta-winter-lights.jpg';
  }
  return event.bannerImage;
}

async function shareContent(title: string, text: string, url: string): Promise<'shared' | 'copied' | 'idle'> {
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // Ignore user cancellation on native share sheet.
  }
  return 'idle';
}

export function ManagedSeasonalEventSection({
  event,
  locale,
  masks,
  printables,
}: {
  event: SeasonalEvent;
  locale: Locale;
  masks: CharacterMask[];
  printables: EventPrintable[];
}) {
  const isEn = locale === 'en';
  const [revealed, setRevealed] = useState<string[]>([]);
  const [sharedKey, setSharedKey] = useState<string>('');
  const name = event.name[locale] || event.name.es;
  const campaign = event.campaignContent;
  const campaignTitle = campaign?.title[locale] || campaign?.title.es || name;
  const campaignIntro = campaign?.intro[locale] || campaign?.intro.es || event.tagline[locale] || event.tagline.es;
  const activities = campaign?.activities || [];
  const heroImage = resolveSeasonalHeroImage(event);
  const dateLocale = isEn ? 'en-GB' : 'es-ES';
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: event.timeZone || 'Europe/Madrid',
  };

  function toggleReveal(id: string) {
    setRevealed((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function handleShare(key: string, title: string, text: string, hash = '#evento-temporada') {
    const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}${hash}` : hash;
    const outcome = await shareContent(title, text, shareUrl);
    if (outcome === 'copied') {
      setSharedKey(key);
      window.setTimeout(() => setSharedKey((current) => (current === key ? '' : current)), 2200);
    }
  }

  return (
    <section
      id="evento-temporada"
      aria-labelledby="seasonal-event-title"
      data-seasonal-section={event.themeKey}
      className="relative isolate overflow-hidden bg-[var(--background-canvas)] px-5 py-16 text-[var(--text-primary)] sm:px-8 sm:py-24"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[var(--seasonal-accent)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[var(--background-secondary)] text-[var(--text-primary)] shadow-[0_24px_80px_rgba(0,0,0,0.28)] ring-1 ring-[var(--border-subtle)]">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--seasonal-accent)]/35 bg-[var(--seasonal-accent)]/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
              {isEn ? 'A story for this season' : 'Una historia de temporada'}
            </span>

            <h2 id="seasonal-event-title" className="mt-4 max-w-3xl text-balance font-display text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              {campaignTitle}
            </h2>

            <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-[var(--text-secondary)]">
              {campaignIntro}
            </p>

            <p className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[var(--background-canvas)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-secondary)] ring-1 ring-[var(--border-subtle)]">
              <CalendarDays className="h-4 w-4 text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]" aria-hidden="true" />
              <span>
                {new Intl.DateTimeFormat(dateLocale, dateOptions).format(new Date(event.startDate))} –{' '}
                {new Intl.DateTimeFormat(dateLocale, dateOptions).format(new Date(event.endDate))}
              </span>
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#event-activities"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--seasonal-accent-strong)] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
              >
                <span aria-hidden="true">{themeGlyph(event.themeKey)}</span>
                <span>{isEn ? 'Explore the adventure' : 'Explora el evento'}</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleShare('hero', campaignTitle, campaignIntro)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--background-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-[var(--seasonal-accent)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
              >
                {sharedKey === 'hero' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    <span>{isEn ? 'Link copied' : 'Enlace copiado'}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]" aria-hidden="true" />
                    <span>{isEn ? 'Share' : 'Compartir'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="group relative min-h-72 overflow-hidden bg-[var(--seasonal-surface-light)] dark:bg-[var(--seasonal-surface-dark)] lg:min-h-[28rem]">
            {heroImage ? (
              <ContentImage
                width={1200}
                height={900}
                src={heroImage}
                alt={isEn ? `Illustration for ${name}` : `Ilustración de ${name}`}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-full min-h-72 items-center justify-center text-8xl" aria-hidden="true">
                {themeGlyph(event.themeKey)}
              </div>
            )}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10"
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                <span aria-hidden="true">{themeGlyph(event.themeKey)}</span>
                <span>{isEn ? 'Family seasonal adventure' : 'Aventura familiar de temporada'}</span>
              </span>
            </div>
          </div>
        </div>

        <div id="event-activities" className="scroll-mt-24 border-t border-[var(--border-subtle)] px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? 'Play and make something' : 'Juega y crea en familia'}
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {isEn ? 'Choose your next little adventure' : 'Elige tu próxima pequeña aventura'}
              </h3>
            </div>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--background-canvas)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              {activities.length} {isEn ? (activities.length === 1 ? 'activity' : 'activities') : (activities.length === 1 ? 'actividad' : 'actividades')}
            </span>
          </div>

          {activities.length ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {activities.map((activity, idx) => {
                const title = activity.title[locale] || activity.title.es;
                const description = activity.description[locale] || activity.description.es;
                const isRevealed = revealed.includes(activity.id);
                const activityShareKey = `activity-${activity.id}`;
                const badgeLabel =
                  activity.kind === 'riddleSet'
                    ? isEn ? 'Riddles' : 'Acertijos'
                    : activity.kind === 'download' || isMaskLibraryActivity(activity.kind, activity.id)
                      ? isEn ? 'Printable' : 'Para imprimir'
                      : isEn ? 'Family game' : 'Juego en familia';

                return (
                  <article
                    key={activity.id}
                    className="group flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-canvas)] p-5 shadow-sm transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-[var(--seasonal-accent)]/50 hover:shadow-xl sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-4">
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--seasonal-surface-light)] text-2xl shadow-inner ring-1 ring-[var(--border-subtle)] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-rotate-6 group-hover:scale-110 dark:bg-[var(--seasonal-surface-dark)]"
                          aria-hidden="true"
                        >
                          {activity.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[var(--seasonal-accent)]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                              {badgeLabel}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-lg font-semibold leading-snug">{title}</h4>
                          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{description}</p>
                        </div>
                      </div>
                    </div>

                    {isMaskLibraryActivity(activity.kind, activity.id) ? (
                      <CharacterMaskDownloads masks={masks} locale={locale} />
                    ) : activity.kind === 'riddleSet' ? (
                      <RiddleCarousel
                        key={`${event.id}:${activity.id}`}
                        activity={activity}
                        locale={locale}
                        onShare={(riddleTitle, riddlePrompt) =>
                          void handleShare(activityShareKey, riddleTitle, riddlePrompt, '#event-activities')
                        }
                        copied={sharedKey === activityShareKey}
                      />
                    ) : activity.kind === 'download' ? (
                      <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
                        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--seasonal-surface-light)] p-3.5 dark:bg-[var(--seasonal-surface-dark)]">
                          <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-lg shadow-sm ring-1 ring-black/10 dark:bg-[#1F1F1F]">
                            📄
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                              PDF A4
                            </p>
                            <p className="truncate text-xs text-[var(--text-secondary)]">
                              {isEn ? 'Ready to print at home' : 'Listo para imprimir en casa'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={activity.resourceUrl}
                            download
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--seasonal-accent-strong)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            <span>{isEn ? 'Download & print' : 'Descargar e imprimir'}</span>
                          </a>
                          <a
                            href={activity.resourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--background-secondary)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-[var(--seasonal-accent)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            <span>{isEn ? 'Preview' : 'Vista previa'}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleShare(activityShareKey, title, description, '#event-activities')}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--seasonal-accent)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                            aria-label={isEn ? `Share ${title}` : `Compartir ${title}`}
                          >
                            {sharedKey === activityShareKey ? (
                              <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                            ) : (
                              <Share2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span className="text-xs">{sharedKey === activityShareKey ? (isEn ? 'Copied' : 'Copiado') : (isEn ? 'Share' : 'Compartir')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 flex flex-1 flex-col justify-end">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            aria-expanded={isRevealed}
                            onClick={() => toggleReveal(activity.id)}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--seasonal-accent)] bg-[var(--seasonal-accent)]/10 px-4 py-2 text-sm font-semibold text-[var(--seasonal-accent-strong)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:bg-[var(--seasonal-accent)]/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)] dark:text-[var(--seasonal-accent)]"
                          >
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {isRevealed
                                ? isEn ? 'Hide the surprise' : 'Ocultar respuesta'
                                : isEn ? 'Discover the surprise' : 'Descubrir la respuesta'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleShare(activityShareKey, title, description, '#event-activities')}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--seasonal-accent)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
                          >
                            {sharedKey === activityShareKey ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                                <span>{isEn ? 'Copied' : 'Copiado'}</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="h-4 w-4" aria-hidden="true" />
                                <span>{isEn ? 'Share' : 'Compartir'}</span>
                              </>
                            )}
                          </button>
                        </div>

                        {isRevealed && (
                          <div
                            role="status"
                            className="mt-4 rounded-xl border border-[var(--seasonal-accent)]/35 bg-[var(--seasonal-surface-light)] p-4 text-sm leading-6 text-[var(--text-primary)] shadow-inner dark:bg-[var(--seasonal-surface-dark)]"
                          >
                            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
                              ✨ {isEn ? 'Curileta’s idea' : 'Idea de Curileta'}
                            </p>
                            <p>{activity.reveal[locale] || activity.reveal.es}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-[var(--border-subtle)] p-5 text-sm text-[var(--text-secondary)]">
              {isEn
                ? 'The story is ready. Activities will appear here when they are added in the event editor.'
                : 'La historia está lista. Las actividades aparecerán aquí cuando se añadan desde la edición del evento.'}
            </p>
          )}

          <EventPrintableDownloads resources={printables} locale={locale} />
        </div>
      </div>
    </section>
  );
}

function RiddleCarousel({
  activity,
  locale,
  onShare,
  copied,
}: {
  activity: NonNullable<SeasonalEvent['campaignContent']>['activities'][number];
  locale: Locale;
  onShare: (title: string, prompt: string) => void;
  copied: boolean;
}) {
  const isEn = locale === 'en';
  const riddles = activity.riddles || [];
  const [index, setIndex] = useState(0);
  const [revealedId, setRevealedId] = useState('');
  const riddle = riddles[index];
  if (!riddle) {
    return (
      <p className="mt-5 rounded-xl bg-[var(--seasonal-surface-light)] p-4 text-sm text-[var(--text-secondary)] dark:bg-[var(--seasonal-surface-dark)]">
        {isEn ? 'Riddles will appear here soon.' : 'Los acertijos aparecerán aquí próximamente.'}
      </p>
    );
  }
  const title = riddle.title[locale] || riddle.title.es;
  const prompt = riddle.prompt[locale] || riddle.prompt.es;
  const answer = riddle.answer[locale] || riddle.answer.es;
  const revealed = revealedId === riddle.id;
  const move = (step: -1 | 1) => {
    setIndex((current) => (current + step + riddles.length) % riddles.length);
    setRevealedId('');
  };

  return (
    <div
      className="mt-5 flex min-h-64 flex-1 flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--seasonal-surface-light)] p-4 dark:bg-[var(--seasonal-surface-dark)] sm:p-5"
      aria-label={isEn ? 'Riddle collection' : 'Colección de acertijos'}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
          {isEn ? 'Riddle' : 'Acertijo'} {index + 1} {isEn ? 'of' : 'de'} {riddles.length}
        </span>
        <span className="text-xs font-semibold text-[var(--text-secondary)]">{title}</span>
      </div>

      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        {riddles.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIndex(idx);
              setRevealedId('');
            }}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              idx === index ? 'bg-[var(--seasonal-accent)]' : 'bg-[var(--background-canvas)] hover:bg-[var(--seasonal-accent)]/40'
            }`}
          />
        ))}
      </div>

      <p className="mt-5 min-h-16 flex-1 text-base font-medium leading-7 text-[var(--text-primary)]" aria-live="polite">
        {prompt}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={revealed}
          onClick={() => setRevealedId(revealed ? '' : riddle.id)}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--seasonal-accent)] bg-[var(--background-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--seasonal-accent-strong)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)] dark:text-[var(--seasonal-accent)]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{revealed ? (isEn ? 'Hide the answer' : 'Ocultar respuesta') : (isEn ? 'Reveal the answer' : 'Descubrir la respuesta')}</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(title, prompt)}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--seasonal-accent)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> : <Share2 className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{copied ? (isEn ? 'Copied' : 'Copiado') : (isEn ? 'Share' : 'Compartir')}</span>
        </button>
      </div>

      {revealed && (
        <p role="status" className="mt-3 rounded-xl border border-[var(--seasonal-accent)]/35 bg-[var(--background-canvas)] p-3.5 text-sm font-medium leading-6 text-[var(--text-primary)]">
          🌟 {answer}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={riddles.length < 2}
          aria-label={isEn ? 'Previous riddle' : 'Acertijo anterior'}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[var(--text-secondary)] transition-all duration-300 hover:bg-[var(--background-canvas)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {isEn ? 'Previous' : 'Anterior'}
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={riddles.length < 2}
          aria-label={isEn ? 'Next riddle' : 'Siguiente acertijo'}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[var(--text-secondary)] transition-all duration-300 hover:bg-[var(--background-canvas)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--seasonal-accent)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isEn ? 'Next' : 'Siguiente'}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function isMaskLibraryActivity(kind: string, id: string) {
  // Keep the approved masks visible during deploys that briefly run before the data migration.
  return kind === 'maskLibrary' || (kind === 'download' && id === 'mascaras-y-coloreo');
}

function themeGlyph(themeKey: string) {
  const glyphs: Record<string, string> = {
    halloween: '🎃',
    christmas: '❄️',
    easter: '🐣',
    valentines: '💗',
    'new-year': '✨',
    'lunar-new-year': '🏮',
    spring: '🌸',
    summer: '🌊',
    autumn: '🍂',
    'earth-day': '🌍',
    'world-book-day': '📚',
    pride: '🌈',
    'st-patrick': '🍀',
    'day-of-the-dead': '🌼',
    'world-childrens-day': '🧩',
    diwali: '🪔',
  };
  return glyphs[themeKey] || '✨';
}
