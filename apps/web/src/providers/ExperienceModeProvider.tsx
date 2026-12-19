'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  getImmersiveGameId,
  resolveExperienceMode,
  type ExperienceMode,
} from './experience-mode';

export interface ExperienceModeContextValue {
  mode: ExperienceMode;
  isGameMode: boolean;
  routeGameId: string | null;
}

const ExperienceModeContext = createContext<ExperienceModeContextValue>({
  mode: 'browsing',
  isGameMode: false,
  routeGameId: null,
});

export function ExperienceModeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mode = resolveExperienceMode(pathname);
  const routeGameId = getImmersiveGameId(pathname);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-experience-mode', mode);
    return () => {
      root.removeAttribute('data-experience-mode');
    };
  }, [mode]);

  const value = useMemo<ExperienceModeContextValue>(
    () => ({ mode, isGameMode: mode === 'game', routeGameId }),
    [mode, routeGameId],
  );

  return <ExperienceModeContext.Provider value={value}>{children}</ExperienceModeContext.Provider>;
}

export function useExperienceMode() {
  return useContext(ExperienceModeContext);
}
