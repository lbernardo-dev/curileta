'use client';

import React from 'react';
import { Locale } from '@curileta/i18n';
import { useSeasonalTheme } from '@/providers/SeasonalThemeProvider';
import { Calendar, ChevronRight, Eye, Palette, Sparkles } from 'lucide-react';
import { EventExperienceControls } from '@/features/events/EventExperienceControls';

const EVENT_SYMBOL: Record<string, string> = {
  halloween: '🎃',
  christmas: '✦',
  spring: '🌼',
  easter: '🐣',
  summer: '☀️',
  valentines: '♥',
  'new-year': '🎆',
  'lunar-new-year': '🏮',
  autumn: '🍂',
  'earth-day': '🌍',
  'world-book-day': '📚',
  pride: '🌈',
  'st-patrick': '🍀',
  'day-of-the-dead': '🌼',
  'world-childrens-day': '🧸',
  diwali: '🪔',
};

export const SeasonalBanner: React.FC<{ locale: Locale }> = ({ locale }) => {
  const {
    activeEvent,
    isSeasonalActive,
    isUserDismissed,
    toggleSeasonalTheme,
    canPlayAmbientAudio,
    ambientAudioPlaying,
    toggleAmbientAudio,
    canPlayScareSound,
    playScareSound,
    canToggleDecorations,
    decorationsVisible,
    toggleDecorations,
    scareEffectsEnabled,
    toggleScareEffects,
    canEnableMotion,
    motionEnabled,
    toggleMotion,
    reducedMotion,
  } = useSeasonalTheme();

  if (!activeEvent || !activeEvent.active) return null;

  const isEn = locale === 'en';
  const eventName = activeEvent.name[locale] || activeEvent.name.es;
  const endDate = new Intl.DateTimeFormat(isEn ? 'en-US' : 'es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(activeEvent.endDate));
  const exploreAnchor = activeEvent.themeKey === 'halloween' && activeEvent.specialChapter ? '#evento-halloween' : '#evento-temporada';

  return (
    <div
      role="banner"
      aria-label={isEn ? 'Seasonal event announcement' : 'Aviso de evento estacional'}
      className="relative z-50 w-full border-b border-white/15 bg-[color-mix(in_srgb,var(--seasonal-accent-strong)_78%,black)] px-3 py-2 text-white shadow-md sm:px-6 sm:py-2.5"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-sm shadow-inner sm:h-8 sm:w-8 sm:text-base">
            {EVENT_SYMBOL[activeEvent.themeKey] || <Sparkles className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <div className="hidden flex-wrap items-center gap-x-2 gap-y-0.5 sm:flex">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/90">
                {isEn ? 'Seasonal special' : 'Especial de temporada'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-white/85">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? `Through ${endDate}` : `Hasta el ${endDate}`}
              </span>
            </div>
            <p className="truncate text-xs font-semibold text-white sm:text-sm">
              {eventName}
              <span className="ml-2 font-normal text-white/90 sm:hidden">
                · {isEn ? `Until ${endDate}` : `Hasta ${endDate}`}
              </span>
            </p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {isSeasonalActive && (
            <a
              href={`/${locale}${exploreAnchor}`}
              className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#fbbf24] px-3 py-1.5 text-xs font-bold text-[#14231c] shadow-sm transition hover:bg-[#fcd34d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>{isEn ? 'Explore' : 'Explorar'}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}

          <EventExperienceControls
            locale={locale}
            event={activeEvent}
            active={isSeasonalActive}
            dismissed={isUserDismissed}
            canEnableSound={canPlayAmbientAudio}
            soundEnabled={ambientAudioPlaying}
            onToggleSound={toggleAmbientAudio}
            canToggleDecorations={canToggleDecorations}
            decorationsVisible={decorationsVisible}
            onToggleDecorations={toggleDecorations}
            canEnableMotion={canEnableMotion}
            motionEnabled={motionEnabled}
            onToggleMotion={toggleMotion}
            canEnableScares={canPlayScareSound}
            scaresEnabled={scareEffectsEnabled}
            onToggleScares={toggleScareEffects}
            onPlayScareSound={playScareSound}
            onToggleTheme={toggleSeasonalTheme}
            reducedMotion={reducedMotion}
          />

          <button
            type="button"
            onClick={toggleSeasonalTheme}
            aria-pressed={isSeasonalActive}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-black/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-3"
            title={isEn
              ? isUserDismissed ? 'Restore the seasonal theme' : 'Temporarily view the regular theme'
              : isUserDismissed ? 'Volver a activar el tema de temporada' : 'Ver temporalmente el tema habitual'}
          >
            {isUserDismissed ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <Palette className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">
              {isUserDismissed
                ? isEn ? 'Restore theme' : 'Activar ambiente'
                : isEn ? 'View regular theme' : 'Ver tema habitual'}
            </span>
            <span className="sr-only sm:hidden">
              {isUserDismissed
                ? isEn ? 'Restore theme' : 'Activar ambiente'
                : isEn ? 'View regular theme' : 'Ver tema habitual'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
