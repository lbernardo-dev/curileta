import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/supabase/admin';
import { SocialSettingsEditor } from './SocialSettingsEditor';

export const metadata: Metadata = { title: 'Redes sociales y difusión · Administración' };

export default async function AdminSocialPage() {
  await requireAdmin(['owner', 'admin', 'editor']);
  return <SocialSettingsEditor />;
}
