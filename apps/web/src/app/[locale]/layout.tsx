import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Locale, isValidLocale } from '@curileta/i18n';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PreviewModeBanner } from '@/components/PreviewModeBanner';
import { RootDocument } from '@/components/RootDocument';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildRootMetadata } from '@/lib/root-metadata';

import { cmsProvider } from '@/lib/cms';
import { SeasonalThemeProvider } from '@/providers/SeasonalThemeProvider';
import { getManagedBaseTheme, getThemeControlState } from '@/lib/events.server';
import { resolveYouTubeChannelSettings } from '@/lib/youtube-channel-settings.server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildRootMetadata(isValidLocale(locale) ? locale : 'es');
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

  const nonce = (await headers()).get('x-nonce') || undefined;

  const [activeEvent, baseSettings, baseTheme] = await Promise.all([
    cmsProvider.getActiveEvent(locale),
    cmsProvider.getSiteSettings(locale),
    getBaseThemeWhenSelected(),
  ]);
  const settings = await resolveYouTubeChannelSettings(baseSettings);

  return (
    <RootDocument lang={locale} nonce={nonce}>
      <SeasonalThemeProvider activeEvent={activeEvent} baseTheme={baseTheme}>
        {activeEvent?.active && activeEvent.themeKey ? (
          <script
            nonce={nonce}
            dangerouslySetInnerHTML={{
              __html: `
                try {
                  var eid = ${serializeJsonForScript(activeEvent.id)};
                  var tkey = ${serializeJsonForScript(activeEvent.themeKey)};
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
            nonce={nonce}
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
        <PreviewModeBanner locale={locale} />
      </SeasonalThemeProvider>
    </RootDocument>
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
