import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@curileta/i18n';
import { buildPageMetadata } from '@/lib/seo-metadata';
import ContactFormClient from './ContactFormClient';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = isValidLocale(locale) ? locale : 'es';
  return buildPageMetadata({
    locale: activeLocale,
    path: '/contacto',
    titleEs: 'Contacto',
    titleEn: 'Contact',
    descriptionEs: 'Escríbenos para consultas editoriales, prensa, colaboraciones, educación y familias. Formulario para personas adultas con aviso de privacidad.',
    descriptionEn: 'Contact us for publishing, press, partnership, education and family enquiries. Form for adults with privacy information.',
  });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return <ContactFormClient locale={locale} />;
}
