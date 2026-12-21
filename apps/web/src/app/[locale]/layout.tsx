import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Locale, isValidLocale } from '@curileta/i18n';
import { ExperienceChrome } from '@/components/ExperienceChrome';
import { PreviewModeBanner } from '@/components/PreviewModeBanner';
import { RootDocument } from '@/components/RootDocument';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildRootMetadata } from '@/lib/root-metadata';

import { cmsProvider } from '@/lib/cms';
import { SeasonalThemeProvider } from '@/providers/SeasonalThemeProvider';
import { ExperienceModeProvider } from '@/providers/ExperienceModeProvider';
import { getManagedBaseTheme, getThemeControlState } from '@/lib/events.server';
import { resolveYouTubeChannelSettings } from '@/lib/youtube-channel-settings.server';
import { getSiteSocialSettings } from '@/lib/social-links.server';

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

  const [activeEvent, baseSettings, baseTheme, socialResult] = await Promise.all([
    cmsProvider.getActiveEvent(locale),
    cmsProvider.getSiteSettings(locale),
    getBaseThemeWhenSelected(),
    getSiteSocialSettings(),
  ]);
  const settings = await resolveYouTubeChannelSettings(baseSettings);

  return (
    <RootDocument lang={locale} nonce={nonce}>
      <ExperienceModeProvider>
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
        <ExperienceChrome
          locale={locale as Locale}
          youtubeChannelUrl={settings.youtubeChannelUrl}
          socialProfiles={socialResult.settings.profiles}
        >
          <main id="main-content" className="flex-grow">
            {children}
          </main>
        </ExperienceChrome>
          <PreviewModeBanner locale={locale} />
        </SeasonalThemeProvider>
      </ExperienceModeProvider>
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
