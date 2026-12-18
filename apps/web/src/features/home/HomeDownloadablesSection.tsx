import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import type { Locale } from '@curileta/i18n';
import type { DownloadableResourceRecord } from '@/lib/downloadables.server';

export function HomeDownloadablesSection({
  locale,
  items,
  sectionConfig,
}: {
  locale: Locale;
  items: DownloadableResourceRecord[];
  sectionConfig?: { titleEs?: string; titleEn?: string; ctaLabelEs?: string; ctaLabelEn?: string; ctaHref?: string };
}) {
  if (!items.length) return null;
  const isEn = locale === 'en';
  const featured = items.slice(0, 4);

  return (
    <section
      id="descargables-home"
      aria-labelledby="descargables-home-title"
      className="landing-section border-t border-white/10 px-5 py-20 text-[var(--landing-ink)] sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
              {isEn ? 'Free family printables' : 'Imprimibles gratuitos'}
            </p>
            <h2 id="descargables-home-title" className="mt-2 font-display text-3xl font-semibold text-white sm:text-5xl">
              {(isEn ? sectionConfig?.titleEn : sectionConfig?.titleEs)
                || (isEn ? 'Masks, letters & wallpapers' : 'Máscaras, cartas y láminas para imprimir')}
            </h2>
          </div>
          <Link
            href={sectionConfig?.ctaHref || `/${locale}/descargables`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-white/20"
          >
            <span>{(isEn ? sectionConfig?.ctaLabelEn : sectionConfig?.ctaLabelEs) || (isEn ? 'View all downloadables' : 'Ver todos los descargables')}</span>
            <ArrowRight size={16} weight="bold" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((item) => {
            const title = isEn ? item.title.en : item.title.es;
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--landing-surface)] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] bg-slate-950">
                  {item.thumbnail_webp_url ? (
                    <Image src={item.thumbnail_webp_url} alt={title} fill sizes="280px" className="object-cover" />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <h3 className="font-display text-base font-semibold text-white">{title}</h3>
                  {item.file_url ? (
                    <a
                      href={item.file_url}
                      download
                      className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <DownloadSimple size={15} weight="bold" />
                      <span>{isEn ? 'Download free' : 'Descargar gratis'}</span>
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
