import type { Metadata } from 'next';
import { RootDocument } from '@/components/RootDocument';
import { buildRootMetadata } from '@/lib/root-metadata';

export const metadata: Metadata = {
  ...buildRootMetadata('es'),
  title: {
    template: '%s | Las Aventuras de Curileta',
    default: 'Panel de administración | Curileta',
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="es">{children}</RootDocument>;
}
