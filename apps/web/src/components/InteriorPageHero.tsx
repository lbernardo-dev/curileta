import React from 'react';

interface InteriorPageHeroProps {
  icon: React.ReactNode;
  eyebrow: string;
  eyebrowIcon?: React.ReactNode;
  title: string;
  accentTitle?: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

export function InteriorPageHero({
  icon,
  eyebrow,
  eyebrowIcon,
  title,
  accentTitle,
  description,
  children,
  className = '',
}: InteriorPageHeroProps) {
  return (
    <header className={`relative mx-auto mb-10 max-w-3xl text-center sm:mb-14 ${className}`}>
      <div
        aria-hidden="true"
        className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#d8c7a5] bg-[#f7f1e1] text-emerald-800 shadow-[0_12px_32px_rgba(25,74,53,0.16)] ring-4 ring-white/70 dark:border-[#313131] dark:bg-[#1F1F1F] dark:text-[var(--seasonal-accent)] dark:ring-[#272727] sm:mb-5 sm:h-20 sm:w-20"
      >
        {icon}
      </div>

      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-900 shadow-sm dark:border-[#313131] dark:bg-[#1F1F1F] dark:text-[var(--seasonal-accent)]">
        {eyebrowIcon && <span aria-hidden="true" className="inline-flex shrink-0 items-center">{eyebrowIcon}</span>}
        <span>{eyebrow}</span>
      </div>

      <h1
        style={{ textWrap: 'balance' }}
        className="font-display text-3xl font-semibold leading-[1.06] tracking-[-0.04em] text-[#19382e] dark:text-white sm:text-5xl md:text-6xl"
      >
        {title}
        {accentTitle && (
          <span className="mt-1.5 block text-[var(--seasonal-accent-strong)] dark:text-[var(--seasonal-accent)]">
            {accentTitle}
          </span>
        )}
      </h1>

      {description && (
        <p
          style={{ textWrap: 'pretty' }}
          className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#4c5e54] dark:text-slate-300 sm:mt-5 sm:text-lg"
        >
          {description}
        </p>
      )}

      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </header>
  );
}
