import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { RootDocument } from '@/components/RootDocument';
import { LocalizedNotFound } from '@/components/LocalizedNotFound';

export const metadata: Metadata = {
  title: 'Página no encontrada | Las Aventuras de Curileta',
  robots: { index: false, follow: false },
};

export default async function GlobalNotFound() {
  const nonce = (await headers()).get('x-nonce') || undefined;
  return (
    <RootDocument lang="es" nonce={nonce}>
      <LocalizedNotFound withSiteChrome />
    </RootDocument>
  );
}
