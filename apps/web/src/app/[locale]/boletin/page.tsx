import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@curileta/i18n';
import { CheckCircle, EnvelopeSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { NewsletterSignupForm } from '@/components/NewsletterSignupForm';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { getNewsletterSettings } from '@/lib/newsletter/newsletter.server';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/boletin',
    titleEs: 'Boletín familiar de historias y cartas de Curileta',
    titleEn: 'Family newsletter of Curileta stories and letters',
    descriptionEs: 'Suscripción gratuita solo para familias, madres, padres y docentes (18+) para recibir historias, cartas y postales de Curileta. Doble confirmación y baja en un clic.',
    descriptionEn: 'Free newsletter exclusively for families, parents and teachers (18+) to receive Curileta stories, letters and postcards. Double opt in and one click unsubscribe.',
  });
}

export default async function NewsletterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ estado?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isValidLocale(locale)) notFound();
  const isEn = locale === 'en';
  const { settings } = await getNewsletterSettings();
  const estado = query.estado || '';

  const noticeMap = {
    confirmado: {
      ok: true,
      title: isEn ? 'Subscription confirmed' : 'Suscripción confirmada',
      body: isEn
        ? 'Thank you. You will receive Curileta stories, letters and postcards when ready. You can unsubscribe in one click from any email.'
        : 'Gracias. Recibirás historias, cartas y postales de Curileta cuando estén listas. Podrás darte de baja en un clic desde cualquier correo.',
    },
    baja: {
      ok: true,
      title: isEn ? 'You have been unsubscribed' : 'Baja completada',
      body: isEn
        ? 'Your email has been unsubscribed from future newsletter messages.'
        : 'Tu correo ha sido dado de baja y no recibirás más envíos del boletín.',
    },
    caducado: {
      ok: false,
      title: isEn ? 'Confirmation link expired' : 'El enlace de confirmación ha caducado',
      body: isEn
        ? 'For security, confirmation links expire after 48 hours. Please submit your email again below.'
        : 'Por seguridad, los enlaces de confirmación caducan a las 48 horas. Puedes volver a solicitar el alta abajo.',
    },
    error: {
      ok: false,
      title: isEn ? 'Invalid or already used link' : 'Enlace no válido o ya utilizado',
      body: isEn
        ? 'We could not validate that link. Please try subscribing again or contact our privacy email.'
        : 'No pudimos validar ese enlace. Puedes volver a suscribirte o escribirnos al correo de privacidad.',
    },
  } as const;

  const activeNotice = estado && estado in noticeMap ? noticeMap[estado as keyof typeof noticeMap] : null;

  return (
    <div className="dark min-h-screen bg-[#131209] px-5 pb-24 pt-page text-white sm:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#313131] bg-[#1F1F1F] text-amber-300">
            <EnvelopeSimple size={28} weight="fill" aria-hidden="true" />
          </span>
          <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            {isEn ? 'Stories and letters by email' : 'Historias y cartas por correo'}
          </h1>
          <p className="text-pretty text-base leading-7 text-slate-300">
            {isEn
              ? 'Exclusively for adults, parents, legal guardians and educators (18+). Zero tracking pixels, double opt in and instant unsubscribe.'
              : 'Exclusivamente para personas adultas, familias y docentes (18+). Sin píxeles de seguimiento, doble confirmación y baja en un clic.'}
          </p>
        </header>

        {activeNotice && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-2xl border p-5 ${activeNotice.ok ? 'border-emerald-500/40 bg-[#181818] text-emerald-200' : 'border-amber-500/40 bg-[#181818] text-amber-200'}`}
          >
            {activeNotice.ok ? <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0" /> : <WarningCircle size={22} weight="fill" className="mt-0.5 shrink-0" />}
            <div>
              <h2 className="text-base font-bold text-white">{activeNotice.title}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-200">{activeNotice.body}</p>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-[#313131] bg-[#1F1F1F] p-6 sm:p-8">
          <NewsletterSignupForm
            locale={locale}
            enabled={settings.enabled}
            frequency={settings.frequency}
          />
        </div>

        <p className="text-center text-xs text-slate-400">
          <Link href={`/${locale}/privacidad`} className="underline underline-offset-4 hover:text-emerald-300">
            {isEn ? 'Privacy policy' : 'Política de privacidad'}
          </Link>
          {' · '}
          <Link href={`/${locale}/cookies`} className="underline underline-offset-4 hover:text-emerald-300">
            {isEn ? 'Cookies and storage' : 'Cookies y almacenamiento'}
          </Link>
        </p>
      </div>
    </div>
  );
}
