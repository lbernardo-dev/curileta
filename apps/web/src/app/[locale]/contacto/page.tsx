import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { generateBreadcrumbSchema } from '@curileta/seo';
import { isValidLocale } from '@curileta/i18n';
import { serializeJsonForScript } from '@/lib/json-ld';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { SITE_URL } from '@/lib/site-identity';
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
  const nonce = (await headers()).get('x-nonce') || undefined;
  const isEn = locale === 'en';
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isEn ? 'Home' : 'Inicio', url: `${SITE_URL}/${locale}` },
    { name: isEn ? 'Contact' : 'Contacto', url: `${SITE_URL}/${locale}/contacto` },
  ]);
  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: isEn ? 'Contact Las Aventuras de Curileta' : 'Contacto de Las Aventuras de Curileta',
    url: `${SITE_URL}/${locale}/contacto`,
    inLanguage: isEn ? 'en' : 'es',
  };
  return (
    <>
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(breadcrumbSchema) }} />
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonForScript(contactSchema) }} />
      <ContactFormClient locale={locale} />
    </>
  );
}
