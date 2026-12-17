import React from 'react';
import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { locales, Locale, isValidLocale } from '@curileta/i18n';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PreviewModeBanner } from '@/components/PreviewModeBanner';
import { CuriletaCompanion } from '@/components/CuriletaCompanion';

import { cmsProvider } from '@/lib/cms';
import { SeasonalThemeProvider } from '@/providers/SeasonalThemeProvider';
import { getManagedBaseTheme, getThemeControlState } from '@/lib/events.server';
import { resolveYouTubeChannelSettings } from '@/lib/youtube-channel-settings.server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: {
      template: locale === 'en' ? '%s | Curileta Adventures' : '%s | Las Aventuras de Curileta',
      default:
        locale === 'en'
          ? 'Curileta — Animated Series & Children’s Books'
          : 'Curileta — Serie Animada en Español y Libros Infantiles',
    },
  };
}

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [activeEvent, baseSettings, baseTheme, draft] = await Promise.all([
    cmsProvider.getActiveEvent(locale),
    cmsProvider.getSiteSettings(locale),
    getBaseThemeWhenSelected(),
    draftMode(),
  ]);
  const settings = await resolveYouTubeChannelSettings(baseSettings);

  return (
    <SeasonalThemeProvider activeEvent={activeEvent} baseTheme={baseTheme}>
      {activeEvent?.active && activeEvent.themeKey ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var eid = ${JSON.stringify(activeEvent.id)};
                var tkey = ${JSON.stringify(activeEvent.themeKey)};
                var isDismissed = localStorage.getItem('curileta-seasonal-disabled:' + eid + ':2026') === 'true' || localStorage.getItem('curileta-seasonal-disabled') === 'true';
                if (!isDismissed) {
                  document.documentElement.setAttribute('data-seasonal-theme', tkey);
                }
              } catch (e) {}
            `,
          }}
        />
      ) : baseTheme ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                document.documentElement.setAttribute('data-site-base-theme', 'active');
              } catch (e) {}
            `,
          }}
        />
      ) : null}
      <Header locale={locale as Locale} />
      <main id="main-content" className="flex-grow">
        {children}
      </main>
      <Footer locale={locale as Locale} youtubeChannelUrl={settings.youtubeChannelUrl} />
      <CuriletaCompanion locale={locale as Locale} />
      {draft.isEnabled ? <PreviewModeBanner locale={locale} /> : null}
    </SeasonalThemeProvider>
  );
}

async function getBaseThemeWhenSelected() {
  try {
    const control = await getThemeControlState();
    return control.mode === 'base' ? await getManagedBaseTheme() : null;
  } catch {
    return null;
  }
}
