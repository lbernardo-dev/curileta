'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Eye, X } from '@phosphor-icons/react';

export function PreviewModeBanner({ locale }: { locale: string }) {
  const [visible, setVisible] = useState(false);
  const isEn = locale === 'en';

  useEffect(() => {
    if (document.cookie.split('; ').some((c) => c.startsWith('curileta-preview-ui=1'))) {
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, []);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label={isEn ? 'Preview mode banner' : 'Barra de vista previa'}
      className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 rounded-full border border-amber-400/50 bg-slate-950/90 px-4 py-2 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl"
    >
      <Eye size={16} weight="duotone" className="text-amber-400" />
      <span>{isEn ? 'Draft Preview Mode' : 'Modo Vista Previa (Borrador)'}</span>
      <Link
        href={`/api/preview/exit?redirect=/${locale}`}
        className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-slate-950 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03] active:scale-[0.98]"
      >
        <X size={12} weight="bold" />
        <span>{isEn ? 'Exit' : 'Salir'}</span>
      </Link>
    </div>
  );
}
