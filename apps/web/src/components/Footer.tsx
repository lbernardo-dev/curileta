'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@curileta/i18n';
import { ThemeToggle } from './ThemeToggle';
import { ArrowUpRight, ShieldCheck } from '@phosphor-icons/react';
import { SocialNetworkIcon } from './SocialNetworkIcon';
import { getActiveSocialProfiles, getSocialIconMeta, type SocialProfileItem } from '@/lib/social-links';
import { NauticalCompassMark } from './NauticalCompassMark';
import { isGoogleAnalyticsConfigured } from '@curileta/analytics';
import { openAnalyticsPreferences } from './AnalyticsConsentManager';
import { resolveOfficialYouTubeUrl } from '@/lib/site-identity';

export const Footer: React.FC<{
  locale: Locale;
  youtubeChannelUrl?: string;
  socialProfiles?: SocialProfileItem[];
}> = ({ locale, youtubeChannelUrl, socialProfiles }) => {
  const isEn = locale === 'en';
  const pathname = usePathname();
  const isHome = pathname === `/${locale}`;
  const fallbackChannelUrl = resolveOfficialYouTubeUrl(youtubeChannelUrl);
  const footerProfiles = getActiveSocialProfiles(socialProfiles, 'footer').map((profile) =>
    profile.iconKey === 'youtube' ? { ...profile, url: resolveOfficialYouTubeUrl(profile.url || fallbackChannelUrl) } : profile,
  );
  const linkClass = isHome
    ? 'text-sm text-[var(--landing-ink-muted)] transition-colors duration-300 hover:text-[var(--landing-accent-strong)]'
    : 'text-sm text-slate-600 transition hover:text-emerald-800 dark:text-slate-300 dark:hover:text-emerald-300';
  const headingClass = isHome
    ? 'mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--landing-ink)]'
    : 'mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-900 dark:text-white';

  return (
    <footer
      data-seasonal-surface="footer"
      className={
        isHome
          ? 'mt-auto border-t border-white/10 bg-[var(--landing-canvas)] text-[var(--landing-ink-muted)]'
          : 'mt-auto border-t border-[#e2e7dd] bg-[#fbfcf8] text-slate-700 transition-colors dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
      }
    >
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12">
        <div className={`grid gap-10 border-b pb-10 md:grid-cols-[1.25fr_0.75fr_0.8fr] ${isHome ? 'border-white/10' : 'border-[#e2e7dd] dark:border-slate-800'}`}>
          <div>
            <Link
              href={`/${locale}`}
              className={`inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 ${isHome ? 'focus-visible:ring-[var(--landing-focus)]' : 'focus-visible:ring-emerald-600'}`}
            >
              <NauticalCompassMark />
              <span className={`font-display text-xl font-semibold tracking-tight ${isHome ? 'text-[var(--landing-ink)]' : 'text-slate-900 dark:text-white'}`}>
                Curileta<span className="text-amber-500">.</span>
              </span>
            </Link>
            <p className={`mt-4 max-w-sm text-sm leading-6 ${isHome ? 'text-[var(--landing-ink-muted)]' : 'text-slate-600 dark:text-slate-400'}`}>
              {isEn
                ? 'Books, places and friendships to inspire a little more curiosity about the world.'
                : 'Libros, lugares y amistades para despertar un poco más de curiosidad por el mundo.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {footerProfiles.map((profile) => {
                const meta = getSocialIconMeta(profile.iconKey);
                return (
                  <a
                    key={profile.id}
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={profile.label}
                    className={
                      isHome
                        ? `flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[var(--landing-surface)] text-[var(--landing-ink)] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${meta.hoverClass}`
                        : `flex h-10 w-10 items-center justify-center rounded-full bg-[#eff2ec] text-slate-700 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] dark:bg-slate-800 dark:text-slate-200 ${meta.hoverClass}`
                    }
                    aria-label={isEn ? `Curileta on ${profile.label}` : `Curileta en ${profile.label}`}
                  >
                    <SocialNetworkIcon iconKey={profile.iconKey} size={20} />
                  </a>
                );
              })}
              {!isHome && <ThemeToggle locale={locale} variant="segmented" />}
            </div>
          </div>

          <div>
            <h2 className={headingClass}>{isEn ? 'Explore' : 'Explorar'}</h2>
            <ul className="space-y-3">
              <li><Link href={`/${locale}/mundo`} className={linkClass}>{isEn ? 'The world' : 'El mundo'}</Link></li>
              <li><Link href={`/${locale}/personajes`} className={linkClass}>{isEn ? 'Characters and friends' : 'Personajes y amigos'}</Link></li>
              <li><Link href={`/${locale}/libros`} className={linkClass}>{isEn ? 'Books' : 'Libros'}</Link></li>
              <li><Link href={`/${locale}/autora`} className={linkClass}>{isEn ? 'Authors' : 'Autoras'}</Link></li>
              <li><Link href={`/${locale}/galeria`} className={linkClass}>{isEn ? 'Gallery' : 'Galería'}</Link></li>
              <li><Link href={`/${locale}/videos`} className={linkClass}>{isEn ? 'Videos' : 'Vídeos'}</Link></li>
              <li><Link href={`/${locale}/juegos`} className={linkClass}>{isEn ? 'Free games' : 'Juegos gratuitos'}</Link></li>
              <li><Link href={`/${locale}/aprender`} className={linkClass}>{isEn ? 'Learning guides' : 'Guías educativas'}</Link></li>
              <li><Link href={`/${locale}/descargables`} className={linkClass}>{isEn ? 'Free printables' : 'Imprimibles gratuitos'}</Link></li>
              <li><Link href={`/${locale}/canciones`} className={linkClass}>{isEn ? 'Songs' : 'Canciones'}</Link></li>
              <li><Link href={`/${locale}/fondos`} className={linkClass}>{isEn ? 'Wallpapers' : 'Fondos de pantalla'}</Link></li>
              <li><Link href={`/${locale}/novedades`} className={linkClass}>{isEn ? 'News' : 'Novedades'}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className={headingClass}>{isEn ? 'Families and partners' : 'Familias y profesionales'}</h2>
            <ul className="space-y-3">
              <li><Link href={`/${locale}/contacto`} className={linkClass}>{isEn ? 'Contact the team' : 'Contactar con el equipo'}</Link></li>
              <li><Link href={`/${locale}/boletin`} className={linkClass}>{isEn ? 'Family newsletter (18+)' : 'Boletín familiar (18+)'}</Link></li>
              <li><Link href={`/${locale}/colaboraciones`} className={linkClass}>{isEn ? 'Partnerships' : 'Colaboraciones'}</Link></li>
              <li><Link href={`/${locale}/prensa`} className={linkClass}>{isEn ? 'Press and media' : 'Prensa y recursos'}</Link></li>
              <li><Link href={`/${locale}/eventos`} className={linkClass}>{isEn ? 'Events' : 'Eventos'}</Link></li>
            </ul>
            <Link
              href={`/${locale}/contacto`}
              className={
                isHome
                  ? 'mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--landing-accent-strong)] hover:text-[var(--landing-accent)]'
                  : 'mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-200'
              }
            >
              {isEn ? 'Get in touch' : 'Escríbenos'} <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className={`flex flex-col gap-5 pt-7 text-xs md:flex-row md:items-center md:justify-between ${isHome ? 'text-[var(--landing-ink-dim)]' : 'text-slate-500 dark:text-slate-400'}`}>
          <div className="inline-flex items-center gap-2">
            <ShieldCheck size={16} weight="duotone" className={isHome ? 'text-[var(--landing-accent)]' : 'text-emerald-700 dark:text-emerald-400'} aria-hidden="true" />
            <span>{isEn ? 'Privacy comes first in experiences made for families.' : 'La privacidad es prioritaria en experiencias para familias.'}</span>
          </div>
          <nav aria-label={isEn ? 'Legal information' : 'Información legal'} className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`/${locale}/privacidad`} className={linkClass}>{isEn ? 'Privacy' : 'Privacidad'}</Link>
            <Link href={`/${locale}/cookies`} className={linkClass}>{isEn ? 'Cookies' : 'Cookies'}</Link>
            {isGoogleAnalyticsConfigured() && (
              <button
                type="button"
                onClick={openAnalyticsPreferences}
                className={`${linkClass} rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${isHome ? 'focus-visible:ring-[var(--landing-focus)] focus-visible:ring-offset-[var(--landing-canvas)]' : 'focus-visible:ring-emerald-700 dark:focus-visible:ring-emerald-300'}`}
              >
                {isEn ? 'Cookie preferences' : 'Preferencias de cookies'}
              </button>
            )}
            <Link href={`/${locale}/legal`} className={linkClass}>{isEn ? 'Legal notice' : 'Aviso legal'}</Link>
            <Link href={`/${locale}/accesibilidad`} className={linkClass}>{isEn ? 'Accessibility' : 'Accesibilidad'}</Link>
          </nav>
        </div>

        <div className={`mt-6 flex flex-col items-center justify-center border-t pt-6 text-center ${isHome ? 'border-white/10' : 'border-[#e2e7dd] dark:border-slate-800'}`}>
          <a
            href="https://romerodevstudio.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="RomeroDev Studio — https://romerodevstudio.com"
            className={`group inline-flex min-h-11 items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
              isHome
                ? 'text-[var(--landing-ink-muted)] hover:bg-white/5 hover:text-[var(--landing-ink)] focus-visible:ring-[var(--landing-focus)]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <Image
              src="/images/brand/romerodev-studio-logo.png"
              alt="RomeroDev Studio"
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
            />
            <span>
              {isEn ? 'Built by ' : 'Desarrollado por '}
              <strong className="font-bold">RomeroDev Studio</strong>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
};
