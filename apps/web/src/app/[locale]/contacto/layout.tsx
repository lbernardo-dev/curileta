import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo-metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: '/contacto',
    titleEs: 'Contacto para familias, prensa y centros educativos',
    titleEn: 'Contact for families, press & schools',
    descriptionEs: 'Contacta con el equipo oficial de Las Aventuras de Curileta para prensa, librerías, colegios y colaboraciones.',
    descriptionEn: 'Get in touch with the official Curileta Adventures team for press, bookstores, schools, and partnerships.',
  });
}

export default function ContactoLayout({ children }: { children: ReactNode }) {
  return children;
}
