'use client';

import { useState } from 'react';
import { Eye, Lightbulb, Sparkle } from '@phosphor-icons/react';
import type { Locale } from '@curileta/i18n';

export interface PublicRiddleItem {
  id: string;
  slug: string;
  difficulty: 'easy' | 'medium' | 'hard';
  title: { es: string; en: string };
  prompt: { es: string; en: string };
  hint: { es: string; en: string };
  answer: { es: string; en: string };
}

export function HomeRiddlesSection({
  locale,
  riddles,
  sectionConfig,
}: {
  locale: Locale;
  riddles: PublicRiddleItem[];
  sectionConfig?: { titleEs?: string; titleEn?: string };
}) {
  const isEn = locale === 'en';
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});

  if (!riddles.length) return null;

  return (
    <section
      id="acertijos-home"
      aria-labelledby="acertijos-home-title"
      className="landing-section border-t border-white/10 px-5 py-20 text-[var(--landing-ink)] sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
          <Sparkle size={14} weight="fill" />
          <span>{isEn ? 'Seasonal Riddles' : 'Acertijos de temporada'}</span>
        </p>
        <h2 id="acertijos-home-title" className="mt-2 font-display text-3xl font-semibold text-white sm:text-5xl">
          {(isEn ? sectionConfig?.titleEn : sectionConfig?.titleEs)
            || (isEn ? 'Can you solve Curileta’s riddles?' : '¿Resuelves los acertijos de Curileta?')}
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {riddles.slice(0, 6).map((riddle) => {
            const title = isEn ? riddle.title.en : riddle.title.es;
            const prompt = isEn ? riddle.prompt.en : riddle.prompt.es;
            const hint = isEn ? riddle.hint.en : riddle.hint.es;
            const answer = isEn ? riddle.answer.en : riddle.answer.es;

            return (
              <article
                key={riddle.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[var(--landing-surface)] p-6 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-amber-300/40"
              >
                <div>
                  <span className="inline-block rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                    {riddle.difficulty === 'hard'
                      ? (isEn ? 'Challenge' : 'Reto')
                      : riddle.difficulty === 'medium'
                        ? (isEn ? 'Medium' : 'Medio')
                        : (isEn ? 'Easy' : 'Fácil')}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--landing-ink-muted)]">{prompt}</p>
                </div>

                <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
                  {hint ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => setOpenHints((p) => ({ ...p, [riddle.id]: !p[riddle.id] }))}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                      >
                        <Lightbulb size={14} weight="duotone" />
                        <span>{openHints[riddle.id] ? (isEn ? 'Hide hint' : 'Ocultar pista') : (isEn ? 'See hint' : 'Ver pista')}</span>
                      </button>
                      {openHints[riddle.id] ? (
                        <p className="mt-1.5 rounded-xl bg-white/5 p-2.5 text-xs text-white/85">{hint}</p>
                      ) : null}
                    </div>
                  ) : null}

                  <div>
                    <button
                      type="button"
                      onClick={() => setOpenAnswers((p) => ({ ...p, [riddle.id]: !p[riddle.id] }))}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Eye size={14} weight="duotone" />
                      <span>{openAnswers[riddle.id] ? (isEn ? 'Hide answer' : 'Ocultar respuesta') : (isEn ? 'Reveal answer' : 'Ver respuesta')}</span>
                    </button>
                    {openAnswers[riddle.id] ? (
                      <p className="mt-2 rounded-xl border border-emerald-400/30 bg-emerald-950/40 p-3 text-xs text-emerald-100">
                        {answer}
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
