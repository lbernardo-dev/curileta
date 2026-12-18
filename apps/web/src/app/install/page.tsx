import { requireAdmin } from '@/lib/supabase/admin';
import { isInitialInstallMode } from '@/lib/installer-auth.server';
import { INSTALLER_ENV_FIELDS } from '@/lib/installer-manifest';
import { InstallerWizard } from '@/features/installer/InstallerWizard';

export const dynamic = 'force-dynamic';

export default async function InstallPage() {
  const initialInstall = isInitialInstallMode();
  if (!initialInstall) {
    await requireAdmin(['owner']);
  }

  const configuredEnvKeys = INSTALLER_ENV_FIELDS
    .filter((field) => Boolean(process.env[field.key]?.trim()))
    .map((field) => field.key);

  return (
    <main className="min-h-screen bg-slate-100 dark:bg-[#121212]">
      <InstallerWizard initialInstall={initialInstall} configuredEnvKeys={configuredEnvKeys} />
    </main>
  );
}
