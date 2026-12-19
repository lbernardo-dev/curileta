import type { ReactNode } from 'react';
import { Geist } from 'next/font/google';
import '@/app/globals.css';
import { generateOrganizationSchema } from '@curileta/seo';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { AnalyticsRouteTracker } from '@/components/AnalyticsRouteTracker';
import { AnalyticsConsentManager } from '@/components/AnalyticsConsentManager';
import { serializeJsonForScript } from '@/lib/json-ld';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.curileta.com').replace(/\/$/, '');
const organizationSchema = generateOrganizationSchema(siteUrl);
const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${siteUrl}/#website`,
  name: 'Curileta',
  alternateName: ['Las Aventuras de Curileta', 'Curileta Adventures', 'Curileta — Web Oficial'],
  url: siteUrl,
  inLanguage: ['es', 'en'],
  creator: {
    '@type': 'Organization',
    name: 'RomeroDev Studio',
    url: 'https://romerodevstudio.com',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: `${siteUrl}/es/videos?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

export function RootDocument({
  lang,
  children,
  nonce,
}: {
  lang: 'es' | 'en';
  children: ReactNode;
  nonce?: string;
}) {
  return (
    <html lang={lang} suppressHydrationWarning>
      <body className={`${geist.variable} font-sans antialiased min-h-screen flex flex-col selection:bg-emerald-300 selection:text-emerald-950 transition-colors duration-300`}>
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonForScript(organizationSchema) }}
        />
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonForScript(websiteSchema) }}
        />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                document.documentElement.classList.add('js');
                try {
                  var stored = localStorage.getItem('curileta-theme');
                  var mql = window.matchMedia('(prefers-color-scheme: dark)');
                  var isDark = stored === 'dark' || ((!stored || stored === 'system') && mql.matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                    document.documentElement.setAttribute('data-theme', 'dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    document.documentElement.setAttribute('data-theme', 'light');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <ThemeProvider>
          <AnalyticsConsentManager />
          <AnalyticsRouteTracker />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
