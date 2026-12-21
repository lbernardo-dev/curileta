'use client';

import type { ReactNode } from 'react';
import { getMessages, type Locale } from '@curileta/i18n';
import { SkipLink } from '@curileta/design-system';
import { useExperienceMode } from '@/providers/ExperienceModeProvider';
import type { SocialProfileItem } from '@/lib/social-links';
import { Header } from './Header';
import { Footer } from './Footer';

export function ExperienceChrome({
  locale,
  youtubeChannelUrl,
  socialProfiles,
  children,
}: {
  locale: Locale;
  youtubeChannelUrl?: string;
  socialProfiles?: SocialProfileItem[];
  children: ReactNode;
}) {
  const { isGameMode } = useExperienceMode();

  if (isGameMode) {
    return (
      <>
        <SkipLink targetId="main-content" label={getMessages(locale).accessibility.skipToContent} />
        {children}
      </>
    );
  }

  return (
    <>
      <Header locale={locale} />
      {children}
      <Footer locale={locale} youtubeChannelUrl={youtubeChannelUrl} socialProfiles={socialProfiles} />
    </>
  );
}
