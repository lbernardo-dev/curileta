import type { Difficulty } from '../gameProgress';

export interface DifficultyProfile {
  id: Difficulty;
  /** Number of starting lives for games that support lives. */
  lives: number;
  /** Whether a countdown timer is enforced by default. */
  timedByDefault: boolean;
  /** Multiplier applied to base time limits (larger = more generous). */
  timeMultiplier: number;
  /** Score multiplier justified by increased challenge. */
  scoreMultiplier: number;
  /** Whether visual hints are shown automatically. */
  hintsEnabled: boolean;
  /** Maximum simultaneous distractors or speed factor multiplier. */
  speedMultiplier: number;
  /** Tolerated mistakes before losing a star or life. */
  errorTolerance: number;
}

export const DIFFICULTY_PROFILES: Record<Difficulty, DifficultyProfile> = {
  explorer: {
    id: 'explorer',
    lives: 5,
    timedByDefault: false,
    timeMultiplier: 1.5,
    scoreMultiplier: 1.0,
    hintsEnabled: true,
    speedMultiplier: 0.78,
    errorTolerance: 2,
  },
  adventurer: {
    id: 'adventurer',
    lives: 3,
    timedByDefault: true,
    timeMultiplier: 1.0,
    scoreMultiplier: 1.25,
    hintsEnabled: false,
    speedMultiplier: 1.0,
    errorTolerance: 1,
  },
  expert: {
    id: 'expert',
    lives: 2,
    timedByDefault: true,
    timeMultiplier: 0.75,
    scoreMultiplier: 1.5,
    hintsEnabled: false,
    speedMultiplier: 1.22,
    errorTolerance: 0,
  },
};

export function getDifficultyProfile(difficulty: Difficulty): DifficultyProfile {
  return DIFFICULTY_PROFILES[difficulty] ?? DIFFICULTY_PROFILES.explorer;
}

/**
 * For profiles with hints enabled (Explorer), gently remove one wrong choice
 * from a multiple-choice list so younger children compare fewer distractors.
 * Never removes the correct answer and never mutates the input array.
 */
export function trimHintOptions<T>(
  options: readonly T[],
  isCorrect: (option: T) => boolean,
  difficulty: Difficulty,
): T[] {
  const profile = getDifficultyProfile(difficulty);
  if (!profile.hintsEnabled || options.length <= 2) return [...options];
  let removeIndex = -1;
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (!isCorrect(options[i]!)) {
      removeIndex = i;
      break;
    }
  }
  if (removeIndex < 0) return [...options];
  return options.filter((_, index) => index !== removeIndex);
}

export interface AdaptivePerformanceSample {
  accuracy: number; // 0..1
  mistakes: number;
  completedQuickly: boolean;
}

/**
 * Gentle, non-punitive adaptive suggestion based on recent performance.
 * Never lowers progress or forces a switch; callers can use this to offer
 * hints or suggest the next difficulty tier.
 */
export function suggestDifficultyAdjustment(
  current: Difficulty,
  sample: AdaptivePerformanceSample,
): { suggested: Difficulty; showExtraHint: boolean } {
  if (sample.accuracy < 0.55 || sample.mistakes >= 4) {
    if (current === 'expert') return { suggested: 'adventurer', showExtraHint: true };
    if (current === 'adventurer') return { suggested: 'explorer', showExtraHint: true };
    return { suggested: 'explorer', showExtraHint: true };
  }

  if (sample.accuracy >= 0.92 && sample.mistakes === 0 && sample.completedQuickly) {
    if (current === 'explorer') return { suggested: 'adventurer', showExtraHint: false };
    if (current === 'adventurer') return { suggested: 'expert', showExtraHint: false };
  }

  return { suggested: current, showExtraHint: false };
}
