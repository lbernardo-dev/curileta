'use client';

import type { Locale } from '@curileta/i18n';
import { ArrowUpRight } from '@phosphor-icons/react';
import { SocialNetworkIcon } from '@/components/SocialNetworkIcon';
import { getActiveSocialProfiles, getSocialIconMeta, type SocialProfileItem } from '@/lib/social-links';

export function HomeSocialSection({
  locale,
  profiles,
}: {
  locale: Locale;
  profiles: SocialProfileItem[];
}) {
  const isEn = locale === 'en';
  const activeProfiles = getActiveSocialProfiles(profiles, 'landing');
  if (activeProfiles.length === 0) return null;

  return (
    <section
      aria-labelledby="home-social-heading"
      className="w-full border-t border-white/10 bg-[#131209] px-5 py-16 text-white sm:px-8 lg:px-12"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            {isEn ? 'Follow the adventure' : 'Sigue la aventura'}
          </p>
          <h2 id="home-social-heading" className="text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {isEn ? 'Curileta on social channels' : 'Curileta en redes sociales'}
          </h2>
          <p className="text-pretty text-sm leading-6 text-slate-300 sm:text-base">
            {isEn
              ? 'New stories, short videos, illustrations and family updates from our official profiles.'
              : 'Nuevas historias, vídeos cortos, ilustraciones y novedades para familias en nuestros perfiles oficiales.'}
          </p>
        </div>

        <ul className="flex flex-wrap items-center justify-center gap-3">
          {activeProfiles.map((profile) => {
            const meta = getSocialIconMeta(profile.iconKey);
            return (
              <li key={profile.id}>
                <a
                  href={profile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={isEn ? `Curileta on ${profile.label}` : `Curileta en ${profile.label}`}
                  className={`inline-flex min-h-12 items-center gap-2.5 rounded-full border border-[#313131] bg-[#1F1F1F] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${meta.hoverClass}`}
                >
                  <SocialNetworkIcon iconKey={profile.iconKey} size={20} />
                  <span>{profile.label}</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" className="opacity-70" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
