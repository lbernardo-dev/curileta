import React from 'react';
import type { Locale } from '@curileta/i18n';
import { Compass } from 'lucide-react';
import { InteriorPageHero } from '@/components/InteriorPageHero';

interface SitePageLayoutProps {
  locale: Locale;
  eyebrow: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  width?: 'narrow' | 'wide';
}

export const SitePageLayout: React.FC<SitePageLayoutProps> = ({
  eyebrow,
  title,
  description,
  icon,
  children,
  width = 'narrow',
}) => (
  <div className="min-h-[calc(100vh-5rem)] bg-[var(--background-canvas)] pt-page pb-12 text-[var(--text-primary)] transition-colors sm:pb-20">
    <div className={`mx-auto px-5 sm:px-8 lg:px-12 ${width === 'wide' ? 'max-w-7xl' : 'max-w-5xl'}`}>
      <InteriorPageHero
        icon={icon ?? <Compass className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
        eyebrow={eyebrow}
        eyebrowIcon={icon}
        title={title}
        description={description}
      />

      <div className="space-y-6">{children}</div>
    </div>
  </div>
);

export const SitePageCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <section className={`rounded-[1.5rem] bg-[var(--background-primary)] p-6 shadow-sm ring-1 ring-[var(--border-subtle)] sm:p-9 ${className}`}>
    {children}
  </section>
);
