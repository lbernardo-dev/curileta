'use client';

import {
  Butterfly,
  DiscordLogo,
  FacebookLogo,
  Globe,
  InstagramLogo,
  LinkedinLogo,
  Microphone,
  PinterestLogo,
  SpotifyLogo,
  TelegramLogo,
  ThreadsLogo,
  TiktokLogo,
  TwitchLogo,
  WhatsappLogo,
  XLogo,
  YoutubeLogo,
} from '@phosphor-icons/react';
import type { SocialIconKey } from '@/lib/social-links';

export function SocialNetworkIcon({
  iconKey,
  size = 20,
  className,
}: {
  iconKey: SocialIconKey;
  size?: number;
  className?: string;
}) {
  switch (iconKey) {
    case 'youtube':
      return <YoutubeLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'instagram':
      return <InstagramLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'facebook':
      return <FacebookLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'pinterest':
      return <PinterestLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'tiktok':
      return <TiktokLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'x':
      return <XLogo size={size} weight="bold" className={className} aria-hidden="true" />;
    case 'threads':
      return <ThreadsLogo size={size} weight="bold" className={className} aria-hidden="true" />;
    case 'linkedin':
      return <LinkedinLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <WhatsappLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'telegram':
      return <TelegramLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'spotify':
      return <SpotifyLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'podcast':
      return <Microphone size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'twitch':
      return <TwitchLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'discord':
      return <DiscordLogo size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'bluesky':
      return <Butterfly size={size} weight="fill" className={className} aria-hidden="true" />;
    case 'globe':
    default:
      return <Globe size={size} weight="bold" className={className} aria-hidden="true" />;
  }
}
