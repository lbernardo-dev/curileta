'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Locale, getMessages } from '@curileta/i18n';
import { LocaleSwitcher } from './LocaleSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { SkipLink } from '@curileta/design-system';
import { SeasonalBanner } from './SeasonalBanner';
import { useSeasonalTheme } from '@/providers/SeasonalThemeProvider';
import { NauticalCompassMark } from './NauticalCompassMark';
import { ArrowRight, BookOpenText, List, X } from '@phosphor-icons/react';

export const Header: React.FC<{ locale: Locale }> = ({ locale }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const t = getMessages(locale);
  const isEn = locale === 'en';
  const isHome = pathname === `/${locale}`;

  const mobileMenuRef = React.useRef<HTMLDivElement>(null);
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const headerRef = React.useRef<HTMLElement>(null);

  // Publish the real height of the fixed header (seasonal banner + floating pill)
  // so interior pages can offset their first section and never sit under the menu.
  React.useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty('--site-header-h', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { rootMargin: '-24px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        return;
      }
      if (event.key === 'Tab' && mobileMenuRef.current) {
        const focusableElements = mobileMenuRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            event.preventDefault();
          }
        } else if (document.activeElement === lastElement) {
          firstElement.focus();
          event.preventDefault();
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    mobileMenuRef.current?.querySelector<HTMLElement>('button, a')?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleBrandClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    setMobileMenuOpen(false);

    if (pathname !== `/${locale}`) return;
    if (window.scrollY <= 8) return;

    event.preventDefault();
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior });
  };

  const navLinks = [
    { href: `/${locale}/curileta`, label: t.navigation.curileta },
    { href: `/${locale}/mundo`, label: t.navigation.world },
    { href: `/${locale}/destinos`, label: isEn ? 'Destinations' : 'Destinos' },
    { href: `/${locale}/personajes`, label: t.navigation.characters },
    { href: `/${locale}/libros`, label: t.navigation.books },
    { href: `/${locale}/videos`, label: t.navigation.videos },
    { href: `/${locale}/galeria`, label: t.navigation.gallery },
    { href: `/${locale}/juegos`, label: t.navigation.games },
  ];

  const isDarkPage = isHome || pathname.includes('/mundo');
  const headerText = isDarkPage ? 'text-white' : 'text-slate-900 dark:text-white';
  const headerMuted = isDarkPage ? 'text-white/65' : 'text-slate-500 dark:text-slate-400';
  const pillClassName = isDarkPage
    ? scrolled
      ? 'border-white/15 bg-slate-950/85 shadow-[0_18px_60px_rgba(0,0,0,0.5)] sm:mt-0'
      : 'border-white/20 bg-slate-950/45 shadow-[0_12px_40px_rgba(0,0,0,0.35)] sm:mt-2'
    : scrolled
      ? 'border-[#d0d6c9] bg-[#fbfcf8]/95 shadow-[0_16px_50px_rgba(28,55,43,0.14)] dark:border-white/15 dark:bg-[#0c1d17]/95 sm:mt-0'
      : 'border-[#e5e9df]/80 bg-[#fbfcf8]/85 shadow-[0_10px_35px_rgba(28,55,43,0.08)] dark:border-white/10 dark:bg-[#0c1d17]/80 sm:mt-2';

  return (
    <>
      <SkipLink targetId="main-content" label={t.accessibility.skipToContent} />
      <div ref={sentinelRef} aria-hidden="true" className="absolute top-0 h-6 w-full" />
      <header ref={headerRef} className="fixed top-0 inset-x-0 z-50 pointer-events-none flex flex-col">
        <div className="pointer-events-auto relative">
          <SeasonalBanner locale={locale} />
          <SeasonalHeaderTrim />
        </div>
        <div className="px-3 pt-2 sm:px-4 sm:pt-3">
        <div
          className={`pointer-events-auto mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 rounded-full border px-3 sm:px-4 xl:gap-3 xl:px-5 backdrop-blur-2xl transition-all duration-500 sm:h-[4.25rem] ${pillClassName}`}
        >
          <Link
            href={`/${locale}`}
            onClick={handleBrandClick}
            className="group flex shrink-0 items-center gap-2 rounded-full p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-focus)]"
          >
            <NauticalCompassMark />
            <div className="flex flex-col">
              <span className={`font-display text-base font-semibold leading-none tracking-tight sm:text-lg xl:text-xl ${headerText}`}>
                Curileta<span className="text-amber-400">.</span>
              </span>
              <span className={`mt-0.5 text-xs font-medium uppercase tracking-[0.08em] ${headerMuted}`}>
                {isEn ? 'Adventures' : 'Las Aventuras'}
              </span>
            </div>
          </Link>

          <nav aria-label={isEn ? 'Main navigation' : 'Navegación principal'} className="hidden min-w-0 items-center gap-0 lg:flex xl:gap-0.5">
            {navLinks.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 rounded-full px-2 py-1.5 text-xs font-medium transition-colors duration-200 xl:px-3 xl:py-2 xl:text-sm ${
                    active
                      ? isDarkPage
                        ? 'bg-white/15 text-white'
                        : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : isDarkPage
                        ? 'text-white/80 hover:bg-white/10 hover:text-white'
                        : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-slate-200 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2">
            {!isHome && <ThemeToggle locale={locale} />}
            <LocaleSwitcher currentLocale={locale} />
            <Link
              href={`/${locale}/libros/las-aventuras-de-curileta`}
              className={`inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] xl:gap-2 xl:px-4 ${
                isDarkPage
                  ? 'border border-[var(--landing-accent)]/60 bg-[var(--landing-accent)]/15 text-[var(--landing-accent-strong)] hover:bg-[var(--landing-accent)] hover:text-[#14231c]'
                  : 'bg-[#1c493b] text-white hover:bg-[#27634e]'
              }`}
            >
              <BookOpenText size={16} weight="duotone" aria-hidden="true" />
              <span>{isEn ? 'The book' : 'El libro'}</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LocaleSwitcher currentLocale={locale} />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                isDarkPage
                  ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-white'
              }`}
              aria-label={mobileMenuOpen ? (isEn ? 'Close navigation menu' : 'Cerrar menú de navegación') : isEn ? 'Open navigation menu' : 'Abrir menú de navegación'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
            </button>
          </div>
        </div>
        </div>
      </header>

      <div
        id="mobile-navigation"
        ref={mobileMenuRef}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileMenuOpen}
        inert={!mobileMenuOpen}
        aria-label={isEn ? 'Mobile navigation menu' : 'Menú de navegación móvil'}
        className={`fixed inset-0 z-[70] lg:hidden ${
          mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        } transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]`}
      >
        <div className="absolute inset-0 bg-[#07110e]/95 backdrop-blur-3xl" aria-hidden="true" />
        <div className="relative flex h-full flex-col px-5 pb-8 pt-5">
          <div className="flex items-center justify-between">
            <Link
              href={`/${locale}`}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-full p-1 text-white"
            >
              <NauticalCompassMark />
              <span className="font-display text-xl font-semibold tracking-tight">
                Curileta<span className="text-amber-400">.</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
              aria-label={isEn ? 'Close navigation menu' : 'Cerrar menú de navegación'}
            >
              <span className="absolute h-0.5 w-5 -rotate-45 rounded-full bg-current" />
              <span className="absolute h-0.5 w-5 rotate-45 rounded-full bg-current" />
            </button>
          </div>

          <nav className="mt-14 flex flex-1 flex-col justify-center gap-1" aria-label={isEn ? 'Mobile navigation' : 'Navegación móvil'}>
            {navLinks.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? 'page' : undefined}
                style={{ transitionDelay: mobileMenuOpen ? `${100 + index * 55}ms` : '0ms' }}
                className={`group flex items-center justify-between border-b border-white/10 py-3.5 text-2xl font-semibold tracking-tight transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  mobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                } ${
                  pathname === link.href || pathname.startsWith(`${link.href}/`)
                    ? 'text-[var(--landing-accent-strong)]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <span>{link.label}</span>
                <ArrowRight size={20} weight="bold" className="text-white/30 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[var(--landing-accent)]" aria-hidden="true" />
              </Link>
            ))}
          </nav>

          <div
            style={{ transitionDelay: mobileMenuOpen ? '520ms' : '0ms' }}
            className={`grid gap-3 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              mobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}
          >
            {!isHome && (
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="text-sm text-white/60">{isEn ? 'Theme' : 'Tema visual'}</span>
                <ThemeToggle locale={locale} variant="segmented" />
              </div>
            )}
            <Link
              href={`/${locale}/libros/las-aventuras-de-curileta`}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-full bg-[var(--landing-accent)] px-5 py-4 text-base font-semibold text-[#14231c]"
            >
              <BookOpenText size={20} weight="duotone" aria-hidden="true" />
              <span>{isEn ? 'Discover the book' : 'Descubre el libro'}</span>
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

    </>
  );
};

function SeasonalHeaderTrim() {
  const { activeEvent, isSeasonalActive } = useSeasonalTheme();
  const decorations = activeEvent?.effects?.decorations || [];
  if (!isSeasonalActive || !activeEvent?.effects?.decorationsEnabled) return null;
  if (activeEvent.themeKey === 'christmas' && decorations.includes('garlands')) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 -bottom-2.5 z-[55] h-4 w-full overflow-visible text-emerald-900/75 dark:text-emerald-300/75"
      >
        <path d="M0 3 C180 18 340 18 520 3 S860 18 1040 3 S1260 14 1440 3" fill="none" stroke="currentColor" strokeWidth="2.2" />
        {[70, 190, 310, 430, 550, 670, 790, 910, 1030, 1150, 1270, 1390].map((x, index) => (
          <circle
            key={x}
            cx={x}
            cy={index % 2 === 0 ? 11 : 14}
            r="3.5"
            fill={index % 3 === 0 ? '#ef6551' : index % 3 === 1 ? '#f1c453' : '#4dba89'}
            stroke="white"
            strokeWidth="0.9"
          />
        ))}
      </svg>
    );
  }
  if (activeEvent.themeKey === 'halloween' && (decorations.includes('bats') || decorations.includes('cornerWebs'))) {
    return <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 left-1/2 z-[55] -translate-x-1/2 text-sm opacity-80">🦇　🕸️　🦇</span>;
  }
  return null;
}
