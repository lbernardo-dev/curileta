import type { Locale } from '@curileta/i18n';
import { NewsletterSignupForm } from '@/components/NewsletterSignupForm';
import type { NewsletterFrequency } from '@/lib/newsletter/types';

export function HomeNewsletterSection({
  locale,
  enabled,
  frequency,
}: {
  locale: Locale;
  enabled: boolean;
  frequency: NewsletterFrequency;
}) {
  if (!enabled) return null;
  const isEn = locale === 'en';

  return (
    <section
      aria-labelledby="home-newsletter-heading"
      className="w-full border-t border-white/10 bg-[#181818] px-5 py-16 text-white sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            {isEn ? 'Family newsletter' : 'Boletín para familias'}
          </p>
          <h2 id="home-newsletter-heading" className="text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {isEn ? 'Stories, letters and postcards by email' : 'Historias, cartas y postales por correo'}
          </h2>
          <p className="text-pretty text-sm leading-6 text-slate-300 sm:text-base">
            {isEn
              ? 'Zero tracking pixels, mandatory confirmation and instant unsubscribe. Built exclusively for parents, guardians and teachers.'
              : 'Sin píxeles de seguimiento, con doble confirmación y baja en un clic. Exclusivo para familias, madres, padres y docentes.'}
          </p>
        </div>

        <div className="rounded-3xl border border-[#313131] bg-[#1F1F1F] p-6 sm:p-8">
          <NewsletterSignupForm locale={locale} enabled={enabled} frequency={frequency} />
        </div>
      </div>
    </section>
  );
}
