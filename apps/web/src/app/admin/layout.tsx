import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { RootDocument } from '@/components/RootDocument';
import { buildRootMetadata } from '@/lib/root-metadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...buildRootMetadata('es'),
  title: {
    template: '%s | Las Aventuras de Curileta',
    default: 'Panel de administración | Curileta',
  },
  robots: { index: false, follow: false },
};

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') || undefined;
  return (
    <RootDocument lang="es" nonce={nonce}>
      {children}
    </RootDocument>
  );
}
