import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/supabase/admin';
import { NewsletterManager } from './NewsletterManager';

export const metadata: Metadata = { title: 'Newsletter e historias por correo · Administración' };

export default async function AdminNewsletterPage() {
  await requireAdmin(['owner', 'admin']);
  return <NewsletterManager />;
}
