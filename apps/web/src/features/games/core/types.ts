import type { Locale } from '@curileta/i18n';
import type { Difficulty } from '../gameProgress';

export type LevelFailReason = 'lives' | 'timeout';

export interface GameHudState {
  lives?: number;
  maxLives?: number;
  timeRemainingMs?: number | null;
  score?: number;
}

export interface GameComponentProps {
  locale: Locale;
  initialLevel: number;
  unlockedLevel: number;
  difficulty?: Difficulty;
  seed?: number;
  paused?: boolean;
  guideSeen?: boolean;
  onGuideSeen?: () => void;
  onLevelComplete: (level: number, stars: number, scoreEarned: number) => void;
  onLevelFail?: (reason: LevelFailReason) => void;
  onHudUpdate?: (hud: GameHudState) => void;
}
