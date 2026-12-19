export type ExperienceMode = 'browsing' | 'game';

const IMMERSIVE_GAME_PATH = /^\/(?:es|en)\/juegos\/([^/]+)\/?$/;

export function getImmersiveGameId(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const match = IMMERSIVE_GAME_PATH.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function resolveExperienceMode(pathname: string | null | undefined): ExperienceMode {
  return getImmersiveGameId(pathname) ? 'game' : 'browsing';
}
