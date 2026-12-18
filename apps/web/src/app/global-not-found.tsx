import type { Metadata } from 'next';
import { RootDocument } from '@/components/RootDocument';
import { LocalizedNotFound } from '@/components/LocalizedNotFound';

export const metadata: Metadata = {
  title: 'Página no encontrada | Las Aventuras de Curileta',
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <RootDocument lang="es">
      <LocalizedNotFound withSiteChrome />
    </RootDocument>
  );
}
