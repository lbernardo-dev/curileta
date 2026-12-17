'use client';

import { useEffect, useState } from 'react';
import { Clock, Sparkle } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';

export function HomeUpcomingEpisodeSection({
  locale,
  premiereAt,
  titleEs,
  titleEn,
  descriptionEs,
  descriptionEn,
}: {
  locale: Locale;
  premiereAt?: string;
  titleEs?: string;
  titleEn?: string;
  descriptionEs?: string;
  descriptionEn?: string;
}) {
  const isEn = locale === 'en';
  const [remaining, setRemaining] = useState<{ days: number; hours: number; minutes: number } | null>(null);

  useEffect(() => {
    if (!premiereAt) return;
    const target = Date.parse(premiereAt);
    if (!Number.isFinite(target)) return;

    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemaining(null);
        return;
      }
      const days = Math.floor(diff / 86_400_000);
      const hours = Math.floor((diff % 86_400_000) / 3_600_000);
      const minutes = Math.floor((diff % 3_600_000) / 60_000);
      setRemaining({ days, hours, minutes });
    };

    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [premiereAt]);

  if (!premiereAt || !remaining) return null;

  return (
    <section
      id="proximo-episodio-home"
      aria-labelledby="upcoming-ep-title"
      className="landing-section border-t border-white/10 px-5 py-16 text-[var(--landing-ink)] sm:px-8 lg:px-12"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-3xl border border-amber-400/25 bg-[var(--landing-surface)] p-8 md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
            <Sparkle size={14} weight="fill" />
            <span>{isEn ? 'Next Premiere' : 'Próximo estreno'}</span>
          </span>
          <h2 id="upcoming-ep-title" className="mt-3 font-display text-2xl font-semibold text-white sm:text-3xl">
            {(isEn ? titleEn : titleEs) || (isEn ? 'A new Curileta adventure is coming soon' : 'Muy pronto llega una nueva aventura de Curileta')}
          </h2>
          {(isEn ? descriptionEn : descriptionEs) ? (
            <p className="mt-2 max-w-xl text-sm text-[var(--landing-ink-muted)]">
              {isEn ? descriptionEn : descriptionEs}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-5 py-4 font-mono text-white">
          <Clock size={20} className="text-amber-300" />
          <div className="text-center">
            <span className="block text-2xl font-bold">{remaining.days}</span>
            <span className="text-[11px] uppercase text-slate-400">{isEn ? 'days' : 'días'}</span>
          </div>
          <span className="text-slate-500">:</span>
          <div className="text-center">
            <span className="block text-2xl font-bold">{String(remaining.hours).padStart(2, '0')}</span>
            <span className="text-[11px] uppercase text-slate-400">h</span>
          </div>
          <span className="text-slate-500">:</span>
          <div className="text-center">
            <span className="block text-2xl font-bold">{String(remaining.minutes).padStart(2, '0')}</span>
            <span className="text-[11px] uppercase text-slate-400">min</span>
          </div>
        </div>
      </div>
    </section>
  );
}
