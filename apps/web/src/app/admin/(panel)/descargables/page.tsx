import { requireAdmin } from '@/lib/supabase/admin';
import { DownloadablesManager } from './DownloadablesManager';

export const dynamic = 'force-dynamic';

export default async function AdminDownloadablesPage() {
  await requireAdmin(['owner', 'admin', 'editor']);
  return <DownloadablesManager />;
}
